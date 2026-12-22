import { Analytics } from './Analytics'
import { InventoryPanel } from './InventoryPanel'
import { Pagination, usePages, LoadState } from './Pagination'
import { ChoiceField } from '../../../shared/fields/ChoiceField'
import React, { useState } from 'react'
import { useReportQuery, useAdminCancelBookingMutation } from '../api'
import type { Reservation } from '../api'
import type { Language } from '../../../shared/hotel/catalog'
import { statusLabels } from '../../booking/bookingData'
import { formatMoney } from '../../../shared/currency/money'

type View = { language: Language }

function Card({ item, language }: { item: Reservation, language: Language }) {
  const ru = language === 'ru'
  const [cancel, state] = useAdminCancelBookingMutation()
  const [pending, setPending] = useState(false)
  return <li className="aura-booking-card">
    <div className="aura-admin-heading">
      <strong>#{item.id.slice(0, 8).toUpperCase()} · {item.hotelName}</strong>
      <span className="aura-booking-status">{statusLabels[item.status][language]}</span>
    </div>
    <div>{item.name} · {item.email}</div>
    <div>{item.checkIn} → {item.checkOut} · {item.roomName?.[language]} · {ru ? 'Гостей' : 'Guests'} {item.guests}</div>
    <strong>{formatMoney(item.total, language, 'RUB')}</strong>
    {item.paymentMethod === 'pay_at_property' && !item.cancelled &&
      <small>{ru ? 'Оплата при заселении · учебная бронь' : 'Pay at check-in · demo reservation'}</small>}
    {state.isError && <p role="alert">{ru ? 'Проверьте статус брони и повторите попытку.' : 'Check the current status and retry.'}</p>}
    {item.actions.includes('cancelled') && <div className="aura-admin-controls">
      {pending ? <>
        <strong>{ru ? 'Отменить бронь?' : 'Cancel booking?'}</strong>
        <button type="button" className="aura-button" disabled={state.isLoading} onClick={async () => {
          await cancel(item.id)
          setPending(false)
        }}>{ru ? 'Да' : 'Yes'}</button>
        <button type="button" className="aura-quiet-button" disabled={state.isLoading}
          onClick={() => setPending(false)}>{ru ? 'Назад' : 'Back'}</button>
      </> : <button type="button" className="aura-quiet-button" onClick={() => setPending(true)}>
        {ru ? 'Отменить бронь' : 'Cancel booking'}
      </button>}
    </div>}
  </li>
}

function Reservations({ language }: View) {
  const ru = language === 'ru'
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const pages = usePages()
  const { currentData, isError, refetch, isFetching } = useReportQuery({
    cursor: pages.cursor, q: query.trim(), status: filter,
  }, { pollingInterval: 20000 })
  return <>
    <p className="aura-muted">{ru ? 'Бронь подтверждается автоматически и завершается в дату выезда. До даты заезда вы можете отменить её по обращению гостя.'
      : 'Bookings are confirmed automatically and end on the departure date. You can cancel a booking on request before the arrival date.'}</p>
    <div className="aura-account-form aura-admin-fields">
      <label>{ru ? 'Поиск по бронированиям' : 'Search bookings'}
        <input type="search" value={query} maxLength={120} onChange={e => { setQuery(e.target.value); pages.reset() }}
          placeholder={ru ? 'Гость, почта, отель, дата или номер' : 'Guest, email, hotel, date or reference'} />
      </label>
      <ChoiceField label={ru ? 'Статус' : 'Status'} value={filter} onChange={v => { setFilter(v); pages.reset() }}
        options={[{ value: '', label: ru ? 'Все статусы' : 'All statuses' },
          ...Object.entries(statusLabels).map(([value, name]) => ({ value, label: name[language] }))]} />
    </div>
    {currentData ? <>
      {!currentData.bookings.length && <p role="status">{ru ? 'Бронирований нет' : 'No bookings'}</p>}
      <ul className="aura-bookings-list">{currentData.bookings.map(item =>
        <Card key={item.id + item.status} item={item} language={language} />)}</ul>
    </> : <LoadState language={language} error={isError} retry={refetch} />}
    <Pagination language={language} pages={pages} cursor={currentData?.nextCursor} disabled={isFetching} />
  </>
}

export function Management({ section, language }: { section: 'reservations' | 'inventory' | 'analytics', language: Language }) {
  const Panel = section === 'inventory' ? InventoryPanel : section === 'analytics' ? Analytics : Reservations
  return <div className="aura-management"><Panel language={language} /></div>
}
