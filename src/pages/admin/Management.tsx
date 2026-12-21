import { CityField } from './CityField'
import { ChoiceField } from '../../shared/ChoiceField'
import React, { useState } from 'react'
import { useEditHotelMutation, useInventoryQuery, useReportQuery, useTransitionMutation } from '../../__data__/api'
import type { Inventory, Report, Reservation } from '../../__data__/api'
import type { Language } from '../../aura-catalog'
import { statusLabels, type Status } from '../../aura-booking-data'
import { formatMoney } from '../../aura-money'

type View = { language: Language, report: Report }
const actions: Partial<Record<Status, [string, string]>> = {
  checkedIn: ['Заселить', 'Check in'],
  completed: ['Завершить проживание', 'Check out'],
  cancelled: ['Отменить бронь', 'Cancel booking'],
}

function Card({ item, language }: { item: Reservation, language: Language }) {
  const ru = language === 'ru'
  const [send, state] = useTransitionMutation()
  const [choice, setChoice] = useState<Status>()
  const pending = choice && item.actions.includes(choice) ? choice : undefined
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
    {item.status === 'checkedIn' && !item.actions.length &&
      <small>{ru ? 'Выселение доступно с даты выезда.' : 'Checkout opens on the departure date.'}</small>}
    {item.status === 'confirmed' &&
      <small>{ru ? 'Заселение доступно с даты заезда до дня выезда.' : 'Check-in is available during the stay, before departure day.'}</small>}
    {state.isError && <p role="alert">{ru ? 'Проверьте статус брони и повторите попытку.' : 'Check the current status and retry.'}</p>}
    {!!item.actions.length && <div className="aura-admin-controls">
      {pending ? <>
        <strong>{actions[pending]?.[ru ? 0 : 1]}?</strong>
        <button type="button" className="aura-button" disabled={state.isLoading} onClick={async () => {
          await send({ id: item.id, status: pending })
          setChoice(undefined)
        }}>{ru ? 'Да' : 'Yes'}</button>
        <button type="button" className="aura-quiet-button" disabled={state.isLoading}
          onClick={() => setChoice(undefined)}>{ru ? 'Назад' : 'Back'}</button>
      </> : item.actions.map((action, index) => <button type="button" key={action}
        className={index === 0 && action !== 'cancelled' ? 'aura-button' : 'aura-quiet-button'}
        onClick={() => setChoice(action)}>{actions[action]?.[ru ? 0 : 1]}</button>)}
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
    <p className="aura-muted">{ru ? 'Брони подтверждаются автоматически. Здесь можно отметить заезд, выезд или отменить бронь до заселения.'
      : 'Bookings are confirmed automatically. Manage check-in, checkout or exceptional cancellations before check-in here.'}</p>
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
    <h2>{ru ? 'Загрузка отелей' : 'Hotel occupancy'} · {report.date}</h2>
    <p className="aura-muted">{ru ? 'Занято на эту ночь / общее количество номеров.' :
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
