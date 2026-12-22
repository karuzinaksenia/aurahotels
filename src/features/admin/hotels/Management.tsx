import { CityField } from './CityField'
import { ChoiceField } from '../../../shared/fields/ChoiceField'
import React, { useState } from 'react'
import { useEditHotelMutation, useInventoryQuery, useReportQuery, useAdminCancelBookingMutation } from '../api'
import type { Inventory, Report, Reservation } from '../api'
import type { Language } from '../../../shared/hotel/catalog'
import { statusLabels } from '../../booking/bookingData'
import { formatMoney } from '../../../shared/currency/money'

type View = { language: Language, report: Report }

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

function Reservations({ report, language }: View) {
  const ru = language === 'ru'
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const matches = report.bookings.filter(b => (!filter || b.status === filter) &&
    [b.name, b.email, b.id, b.hotelName, b.checkIn, b.checkOut].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <p className="aura-muted">{ru ? 'Бронь подтверждается автоматически и завершается в дату выезда. До даты заезда вы можете отменить её по обращению гостя.'
      : 'Bookings are confirmed automatically and end on the departure date. You can cancel a booking on request before the arrival date.'}</p>
    <div className="aura-account-form aura-admin-fields">
      <label>{ru ? 'Поиск по бронированиям' : 'Search bookings'}
        <input type="search" value={query} onChange={e => setQuery(e.target.value)}
          placeholder={ru ? 'Гость, почта, отель, дата или номер' : 'Guest, email, hotel, date or reference'} />
      </label>
      <ChoiceField label={ru ? 'Статус' : 'Status'} value={filter} onChange={setFilter}
        options={[{ value: '', label: ru ? 'Все статусы' : 'All statuses' },
          ...Object.entries(statusLabels).map(([value, name]) => ({ value, label: name[language] }))]} />
    </div>
    <p role="status">{ru ? 'Найдено' : 'Results'} · {matches.length}</p>
    <ul className="aura-bookings-list">{matches.map(item =>
      <Card key={item.id + item.status} item={item} language={language} />)}</ul>
  </>
}

function Analytics({ report, language }: View) {
  const ru = language === 'ru'
  const { bookings, stats } = report
  const metrics = [
    [ru ? 'Всего бронирований' : 'All bookings', bookings.length],
    [ru ? 'Аккаунты гостей' : 'Guest accounts', report.guests],
    ...Object.entries(statusLabels).map(([key, label]) => [label[language], bookings.filter(b => b.status === key).length]),
  ]
  const ranked = [...stats].sort((a, b) => b.count - a.count)
  const popular = ranked.filter(h => h.count > 0).slice(0, 5)
  return <>
    <dl className="aura-metrics">{metrics.map(([label, count]) => <div key={label}>
      <dt>{label}</dt><dd>{count}</dd>
    </div>)}</dl>
    <h2>{ru ? 'Популярные отели' : 'Top hotels'}</h2>
    <p className="aura-muted">{ru ? 'По числу бронирований за всё время, без отмен и отказов.' : 'All-time bookings excluding cancellations and declines.'}</p>
    {popular.length ? <ol>{popular.map(h => <li key={h.id}>{h.name} · {h.count}</li>)}</ol> :
      <p>{ru ? 'Пока нет бронирований' : 'No bookings yet'}</p>}
    <h2>{ru ? 'Брони на эту ночь' : 'Tonight’s reservations'} · {report.date}</h2>
    <p className="aura-muted">{ru ? 'Забронировано в Aura Hotels / всего номеров.' :
      'Reserved tonight / total units.'}</p>
    <ul className="aura-occupancy">{ranked.map(h => {
      const occupied = h.rooms.reduce((n, r) => n + r.occupied, 0)
      const total = h.rooms.reduce((n, r) => n + r.stock, 0)
      return <li key={h.id}><span>{h.name}</span><progress aria-label={h.name} value={occupied} max={total} />
        <span>{occupied} / {total} · {Math.round(100 * occupied / total)}%</span></li>
    })}</ul>
  </>
}

function Editor({ hotel, language, report, onSaved }: View & { hotel: Inventory, onSaved: (saved: boolean) => void }) {
  const ru = language === 'ru'
  const [save, state] = useEditHotelMutation()
  const [message, setMessage] = useState('')
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name) || '').trim()
    const result = await save({ ...hotel, name: field('name'), city: field('city'), stars: Number(field('stars')),
      description: { ru: field('ru'), en: field('en') },
      rooms: hotel.rooms.map(r => ({ ...r, stock: Number(field('stock-' + r.id)),
        price: Number(field('price-' + r.id)), closed: form.has('closed-' + r.id) })) })
    if (result.error) {
      const code = 'data' in result.error ? (result.error.data as { error?: string })?.error : ''
      setMessage(code === 'occupied' ? (ru ? 'На отдельные даты уже забронировано больше номеров.' : 'Existing stays require more rooms.')
        : code === 'stale' ? (ru ? 'Данные изменились. Проверьте обновлённые поля.' : 'Data changed. Check refreshed values.')
          : (ru ? 'Не удалось сохранить. Проверьте данные.' : 'Check the form and try again.'))
    } else onSaved(true)
  }
  return <form className="aura-account-form" onSubmit={submit}>
    <p className="aura-form-note">{ru ? '* Обязательные поля. Остальные можно пропустить.' : '* Required fields. Other fields are optional.'}</p>
    <fieldset className="aura-admin-group">
      <legend>{ru ? 'Об отеле' : 'Hotel details'}</legend>
      <div className="aura-admin-fields">
        <label>{ru ? 'Название' : 'Name'} *<input name="name" required maxLength={120} defaultValue={hotel.name} /></label>
        <CityField language={language} initial={hotel.city} onChange={() => onSaved(false)} />
        <ChoiceField label={ru ? 'Звёзды' : 'Stars'} name="stars" required defaultValue={String(hotel.stars)}
          onChange={() => onSaved(false)} options={[{ value: '0', label: ru ? 'Не указано' : 'Unspecified' },
            ...[3,4,5].map(n => ({ value: String(n), label: n + ' ★' }))]} />
        {(['ru','en'] as const).map(lang => <label key={lang}>{ru ? 'Описание' : 'Description'} · {lang.toUpperCase()} *
          <textarea name={lang} required rows={4} maxLength={4000} defaultValue={hotel.description[lang]} /></label>)}
      </div>
    </fieldset>
    {hotel.rooms.map(room => {
      const info = report.stats.find(h => h.id === hotel.id)?.rooms.find(r => r.id === room.id)
      return <fieldset key={room.id} className="aura-admin-group">
        <legend>{room.name[language]}</legend>
        {info && <small>{ru ? 'На сегодня занято' : 'Reserved tonight'} {info.occupied} · {ru ? 'Свободно' : 'Available'} {info.free}</small>}
        <div className="aura-admin-fields">
          <label>{ru ? 'Цена за ночь, ₽' : 'Rate per night, ₽'} *<input type="number" min={1} max={10000000} name={'price-' + room.id} defaultValue={room.price} required /></label>
          <label>{ru ? 'Количество номеров' : 'Units'} *<input type="number" min={1} max={10000} name={'stock-' + room.id} defaultValue={room.stock} required /></label>
        </div>
        <div className="aura-admin-choices"><label><input type="checkbox" name={'closed-' + room.id} defaultChecked={room.closed} />
          {ru ? 'Закрыть для новых бронирований' : 'Close to new bookings'}</label></div>
      </fieldset>
    })}
    {message && <p role="alert">{message}</p>}
    <button className="aura-button" disabled={state.isLoading} type="submit">{ru ? 'Сохранить изменения' : 'Save changes'}</button>
  </form>
}

function InventoryPanel({ report, language }: View) {
  const ru = language === 'ru'
  const { data, isError } = useInventoryQuery(undefined, { refetchOnMountOrArgChange: true })
  const [selected, setSelected] = useState('')
  const [saved, setSaved] = useState(false)
  const hotel = data?.find(h => h.id === selected) ?? data?.[0]
  if (!hotel) return <p role="status">{isError ? (ru ? 'Ошибка загрузки' : 'Could not load') : '…'}</p>
  return <>
    <ChoiceField label={ru ? 'Выберите отель' : 'Select hotel'} value={hotel.id}
      onChange={id => { setSelected(id); setSaved(false) }}
      options={data.map(h => ({ value: h.id, label: h.name }))} />
    <div onChange={() => setSaved(false)}>
      <Editor key={hotel.id + hotel.revision} report={report} hotel={hotel} language={language} onSaved={setSaved} />
    </div>
    {saved && <p role="status">{ru ? 'Изменения сохранены' : 'Changes saved'}</p>}
  </>
}

export function Management({ section, language }: { section: 'reservations' | 'inventory' | 'analytics', language: Language }) {
  const { currentData, isError, refetch } = useReportQuery(undefined, { pollingInterval: 20000, refetchOnMountOrArgChange: true })
  if (isError) return <button className="aura-quiet-button" type="button" onClick={refetch}>
    {language === 'ru' ? 'Ошибка загрузки. Повторить' : 'Could not load. Retry'}</button>
  if (!currentData) return <p role="status">{language === 'ru' ? 'Загрузка…' : 'Loading…'}</p>
  const Panel = section === 'inventory' ? InventoryPanel : section === 'analytics' ? Analytics : Reservations
  return <div className="aura-management"><Panel report={currentData} language={language} /></div>
}
