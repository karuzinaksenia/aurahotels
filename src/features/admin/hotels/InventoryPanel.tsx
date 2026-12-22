import React, { useState } from 'react'
import { ChoiceField } from '../../../shared/fields/ChoiceField'
import type { Language } from '../../../shared/hotel/catalog'
import { useInventoryQuery, useDeleteHotelMutation } from '../api'
import type { Inventory } from '../api'
import { Pagination, usePages, LoadState } from './Pagination'
import { HotelEditor } from './HotelEditor'

function DeleteHotel({ hotel, language, done }: { hotel: Inventory, language: Language, done: () => void }) {
  const ru = language === 'ru'
  const [confirm, setConfirm] = useState(false)
  const [remove, state] = useDeleteHotelMutation()
  const code = state.error && 'data' in state.error && (state.error.data as { error?: string })?.error
  if (!confirm) return <button className="aura-quiet-button aura-remove-hotel" type="button" onClick={() => setConfirm(true)}>
    {ru ? 'Удалить отель' : 'Remove hotel'}</button>
  return <section className="aura-admin-group">
    <strong>{ru ? 'Убрать из каталога' : 'Remove from catalogue'} «{hotel.name}»?</strong>
    <p>{ru ? 'История броней сохранится. Отель с действующими или будущими бронями удалить нельзя.'
      : 'Booking history will remain. Current or future stays prevent removal.'}</p>
    <div className="aura-admin-controls">
      <button className="aura-quiet-button" type="button" disabled={state.isLoading}
        onClick={() => { state.reset(); setConfirm(false) }}>{ru ? 'Назад' : 'Back'}</button>
      <button type="button" className="aura-button" disabled={state.isLoading} onClick={async () => {
        const result = await remove({ id: hotel.id, revision: hotel.revision })
        if (!result.error) done()
      }}>{ru ? 'Да, удалить' : 'Yes, remove'}</button>
    </div>
    {state.isError && <p role="alert">{code === 'occupied' ? (ru ? 'В этом отеле есть активные брони.' : 'This hotel has active bookings.')
      : (ru ? 'Проверьте актуальные данные и повторите попытку.' : 'Check current data and retry.')}</p>}
  </section>
}

export function InventoryPanel({ language }: { language: Language }) {
  const ru = language === 'ru'
  const pages = usePages()
  const [q,setQ] = useState('')
  const [selected,setSelected] = useState('')
  const [message,setMessage] = useState('')
  const { currentData, isError, refetch, isFetching } = useInventoryQuery({ cursor: pages.cursor, q: q.trim() })
  const hotel = currentData?.items.find(h => h.id === selected) ?? currentData?.items[0]
  return <>
    <div className="aura-account-form aura-admin-fields">
      <label>{ru ? 'Поиск по названию' : 'Search by hotel name'}
        <input type="search" value={q} maxLength={120} onChange={e => {
          setQ(e.target.value); setSelected(''); setMessage(''); pages.reset()
        }} />
      </label>
      {hotel && <ChoiceField label={ru ? 'Выберите отель' : 'Select hotel'} value={hotel.id}
        onChange={id => { setSelected(id); setMessage('') }}
        options={currentData.items.map(h => ({ value: h.id, label: h.name + ' · ' + (ru ? h.cityRu : h.cityEn) }))} />}
    </div>
    <Pagination language={language} pages={pages} cursor={currentData?.nextCursor} disabled={isFetching} />
    {message && <p role="status">{message}</p>}
    {!currentData ? <LoadState language={language} error={isError} retry={refetch} />
      : !hotel ? <p>{ru ? 'Отели не найдены' : 'No hotels found'}</p>
        : <React.Fragment key={hotel.id + hotel.revision}>
          <HotelEditor hotel={hotel} language={language}
            onSaved={saved => setMessage(saved ? (ru ? 'Изменения сохранены' : 'Changes saved') : '')} />
          <DeleteHotel hotel={hotel} language={language} done={() => {
            pages.reset(); setSelected(''); setMessage(ru ? 'Отель удалён из каталога' : 'Hotel removed from catalogue')
          }} />
        </React.Fragment>}
  </>
}
