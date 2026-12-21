import { message as confirmationMessage } from '../stubs/api/booking-confirmation'
import { StayDates } from './shared/search/StayDates'
import { hotelUrl, catalogUrl as catalogPath } from './shared/routes'
import { useFeatures } from './__data__/features'
import React, { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCurrency } from './aura-currency'
import { formatMoney } from './aura-money'
import type { Hotel, Language } from './aura-catalog'

import { useAvailabilityQuery, useBookingsQuery, useBookMutation, useCancelMutation } from './__data__/api'
import type { Loyalty } from './__data__/api'
import { statusLabels, dateTimestamp, dayMs, guestsValid, localDate, nextDate, priceStay, readBookings, cancelBooking } from './aura-booking-data'
import type { Booking, Stay } from './aura-booking-data'

const labels = {
  ru: {
    book: 'Забронировать', title: 'Выберите даты', checkIn: 'Заезд', checkOut: 'Выезд',
    guests: 'Гости', nightly: 'За ночь', total: 'Итого',
    arrivalError: 'Выберите сегодняшнюю или более позднюю дату заезда.',
    departureError: 'Дата выезда должна быть позже даты заезда.',
    guestsError: 'Укажите число гостей в пределах вместимости номера.',
    unavailable: 'Не удалось открыть список бронирований в этом браузере.',
    confirmed: 'Бронирование подтверждено', bookings: 'Мои бронирования',
    empty: 'Здесь появятся ваши бронирования.', catalog: 'Посмотреть отели',
    cancel: 'Отменить бронь', confirmCancel: 'Подтвердить отмену',
    keep: 'Сохранить бронь', cancelPrompt: 'Отменить это бронирование?',
    active: 'Активна', cancelled: 'Отменена',
    number: 'Номер брони', nights: 'Ночей', room: 'Категория номера', capacity: 'Вместимость',
  },
  en: {
    book: 'Book this stay', title: 'Choose your dates', checkIn: 'Check-in', checkOut: 'Check-out',
    guests: 'Guests', nightly: 'Per night', total: 'Total',
    arrivalError: 'Choose a check-in date that is today or later.',
    departureError: 'Choose a check-out date after check-in.',
    guestsError: 'Choose a guest count within the room capacity.',
    unavailable: 'Bookings could not be opened in this browser.',
    confirmed: 'Booking confirmed', bookings: 'My bookings',
    empty: 'Your bookings will appear here.', catalog: 'Browse hotels',
    cancel: 'Cancel booking', confirmCancel: 'Confirm cancellation',
    keep: 'Keep booking', cancelPrompt: 'Cancel this booking?',
    active: 'Active', cancelled: 'Cancelled',
    number: 'Booking reference', nights: 'Nights', room: 'Room category', capacity: 'Maximum guests',
  },
}

function formatDate(value: string, language: Language) {
  return new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dateTimestamp(value))
}

function Confirmation({ booking, language }: { booking: Booking, language: Language }) {
  if (booking.status !== 'confirmed' || !booking.roomName || booking.paymentMethod !== 'pay_at_property') return null
  const ru = language === 'ru'
  function download() {
    const { subject, text } = confirmationMessage(booking, language)
    const file = new Blob(['\uFEFF', subject, '\n\n', text], { type: 'text/plain;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'Aura-' + booking.id.slice(0, 8).toUpperCase() + '.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  }
  return <div className="aura-confirmation">
    <strong>{ru ? 'Оплата при заселении' : 'Pay at check-in'} · {formatMoney(booking.total, language, 'RUB')}</strong>
    <small>{ru ? 'Бронь действует только в учебном каталоге Aura Hotels. Отель её не получает. Деньги не списаны.'
      : 'This demo reservation is only in Aura Hotels. The hotel has not received it. No payment was taken.'}</small>
    {booking.confirmationEmail === 'queued' && <small>{ru ? 'Письмо поставлено в очередь.' : 'Confirmation email queued.'}</small>}
    {booking.confirmationEmail === 'accepted' && <small>{ru ? 'Почтовый сервис принял письмо.' : 'Email accepted by the mail service.'}</small>}
    {booking.confirmationEmail === 'failed' && <small>{ru ? 'Письмо отправить не удалось. Бронь сохранена.' : 'Email failed. Your booking is saved.'}</small>}
    <button type="button" className="aura-quiet-button" onClick={download}>{ru ? 'Скачать подтверждение' : 'Download confirmation'}</button>
  </div>
}

export function BookingForm({
  hotel,
  language,
  today: configuredToday,
  initialValues,
  initialRoom,
  bookingsUrl,
  loyalty,
}: {
  hotel: Hotel,
  language: Language,
  today?: string,
  initialValues?: Partial<Stay>,
  initialRoom?: string | null,
  bookingsUrl: string,
  loyalty: Loyalty,
}) {
  const features = useFeatures()
  const text = labels[language]
  const currency = useCurrency()
  const formId = useId()
  const today = configuredToday && Number.isFinite(dateTimestamp(configuredToday)) ? configuredToday : localDate()
  const [checkIn, setCheckIn] = useState(() => (
    initialValues?.checkIn && Number.isFinite(dateTimestamp(initialValues.checkIn)) && initialValues.checkIn >= today
      ? initialValues.checkIn
      : today
  ))
  const [checkOut, setCheckOut] = useState(() => (
    initialValues?.checkOut && Number.isFinite(dateTimestamp(initialValues.checkOut)) && initialValues.checkOut > checkIn
      ? initialValues.checkOut
      : nextDate(checkIn)
  ))
  const [guests, setGuests] = useState(() => (
    guestsValid(initialValues?.guests) && initialValues.guests <= hotel.maxGuests
      ? initialValues.guests
      : Math.min(2, hotel.maxGuests)
  ))
  const [roomId, setRoomId] = useState(() => hotel.rooms?.find(room => room.id === initialRoom)?.id ??
    hotel.rooms?.filter(room => !room.closed && room.maxGuests >= guests).sort((a, b) => a.price - b.price)[0]?.id ?? hotel.rooms?.[0]?.id)
  const room = hotel.rooms?.find(room => room.id === roomId)
  const capacity = room?.maxGuests ?? hotel.maxGuests
  const rate = room?.price ?? hotel.price
  const [submitted, setSubmitted] = useState(false)
  const [saved, setSaved] = useState<Booking | null>(null)
  const [failure, setFailure] = useState('')

  const { arrivalError, departureError, guestsError, total } = priceStay({ checkIn, checkOut, guests }, today, capacity, rate)
  const ru = language === 'ru'
  const validDates = !arrivalError && !departureError
  const availability = useAvailabilityQuery({ checkIn, checkOut, hotelId: hotel.id }, {
    skip: !validDates || !!saved, pollingInterval: 20000, refetchOnMountOrArgChange: true,
  })
  const counts = availability.currentData?.[hotel.id]
  const left = room && !room.closed ? counts?.[room.id] : 0
  const [book, bookingState] = useBookMutation()
  const [redeem, setRedeem] = useState(false)
  const [requestId] = useState(() => crypto.randomUUID())
  const discount = features.loyaltyProgram ? loyalty?.discount ?? 0 : 0
  const subtotal = Math.round(total * (100 - discount) / 100)
  const available = features.birthdayBonus ? Math.min(loyalty?.points ?? 0, subtotal) : 0
  const points = redeem ? available : 0
  const arrivalInput = useRef<HTMLButtonElement>(null)
  const departureInput = useRef<HTMLButtonElement>(null)
  const guestsInput = useRef<HTMLInputElement>(null)
  const successMessage = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (saved) successMessage.current?.focus()
  }, [saved])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setFailure('')

    const invalidField = arrivalError ? arrivalInput : departureError ? departureInput : guestsError ? guestsInput : null
    if (invalidField) {
      invalidField.current?.focus()
      return
    }

    if (bookingState.isLoading || !room || !left) return
    try {
      const booking = await book({ id: requestId, language, hotelId: hotel.id, roomId: room.id, checkIn, checkOut, guests,
        points, total: subtotal - points }).unwrap()
      setSaved(booking)
    } catch (error) {
      const code = (error as { data?: { error?: string } })?.data?.error
      if (code === 'sold_out') {
        setFailure(ru ? 'Последний номер уже забрали. Выберите другие даты или категорию.' : 'The last room was taken. Try different dates or a different room.')
      } else if (code === 'stale') {
        setFailure(ru ? 'Цена или баланс бонусов изменились. Проверьте сумму перед повторным бронированием.' : 'Price or points changed. Check the updated total before trying again.')
      } else {
        setFailure(ru ? 'Не удалось получить подтверждение. Перед повторной попыткой проверьте свои бронирования.' : 'No confirmation received. Check your bookings before trying again.')
      }
    }
  }

  return (
    <section className="aura-booking-panel" aria-labelledby={formId}>
      <h2 id={formId} ref={successMessage} tabIndex={saved ? -1 : undefined} className="aura-booking-heading">
        {saved ? text.confirmed : text.title}
      </h2>
      {saved ? (
        <div className="aura-booking-success">
          <p className="aura-booking-status">{text.number} · {saved.id.slice(0, 8).toUpperCase()}</p>
          <strong>{saved.hotelName} · {saved.roomName?.[language]}</strong>
          <p>{formatDate(saved.checkIn, language)} — {formatDate(saved.checkOut, language)} · {text.guests} {saved.guests}</p>
          <Confirmation booking={saved} language={language} />
          <Link className="aura-button" to={bookingsUrl}>{text.bookings}</Link>
        </div>
      ) : (
        <form className="aura-booking-form" onSubmit={submit} noValidate>
          {hotel.rooms && <label className="aura-booking-room">
            {text.room}
            <select value={roomId} onChange={event => { setRoomId(event.target.value); setFailure('') }}>
              {hotel.rooms.map(option => <option key={option.id} value={option.id}>
                {option.name[language]} · {formatMoney(option.price, language, currency)}
                {counts && ' · ' + (ru ? 'своб. ' : 'left ') + (counts[option.id] ?? 0)}
              </option>)}
            </select>
            <small>{text.capacity} {capacity}</small>
          </label>}
          <div className="aura-booking-fields">
            <StayDates language={language} today={today} labels={text} value={{ checkIn, checkOut }}
              arrivalRef={arrivalInput} departureRef={departureInput} onChange={range => {
                setCheckIn(range.checkIn)
                setCheckOut(range.checkOut)
                setFailure('')
              }} />
            {submitted && (arrivalError || departureError) &&
              <span role="alert" className="aura-booking-error">{arrivalError ? text.arrivalError : text.departureError}</span>}
            <label>
              <span>{text.guests}</span>
              <input
                ref={guestsInput}
                name="guests"
                type="number"
                inputMode="numeric"
                min={1}
                max={capacity}
                step={1}
                value={guests || ''}
                onChange={event => setGuests(Number(event.target.value))}
                aria-invalid={submitted && guestsError}
                aria-describedby={submitted && guestsError ? formId + '-guests' : undefined}
                required
              />
              {submitted && guestsError && <span className="aura-booking-error" id={formId + '-guests'}>{text.guestsError}</span>}
            </label>
          </div>
          {validDates && <div role="status">
            {availability.isError ? <button type="button" className="aura-quiet-button" onClick={() => availability.refetch()}>
              {ru ? 'Повторить проверку наличия' : 'Retry availability check'}</button>
              : left === undefined ? (ru ? 'Проверяем наличие…' : 'Checking availability…')
                : left > 0 ? (ru ? 'Свободных номеров на все даты — ' : 'Available for the whole stay — ') + left
                  : <>{ru ? 'Выберите другую категорию или даты. ' : 'Try a different room or dates. '}
                    <Link to={{ pathname: catalogPath, search: new URLSearchParams({ checkIn, checkOut, guests: String(guests) }).toString() }}>
                      {ru ? 'Другие отели на эти даты' : 'Other hotels for these dates'}</Link></>}
          </div>}
          {discount > 0 && <p>Aura Club · {loyalty.level} −{discount}%</p>}
          {available > 0 && !arrivalError && !departureError && <label className="aura-redeem">
            <input type="checkbox" checked={redeem} onChange={event => setRedeem(event.target.checked)} />
            {language === 'ru' ? 'Списать бонусы' : 'Redeem points'} · −{formatMoney(available, language, currency)}
          </label>}
          <div className="aura-booking-total" aria-live="polite">
            <span>{text.nightly} {formatMoney(rate, language, currency)}</span>
            {!arrivalError && !departureError && <strong>{text.total} {formatMoney(subtotal - points, language, currency)}</strong>}
          </div>
          <div className="aura-confirmation">
            <strong>{ru ? 'Оплата при заселении' : 'Pay at check-in'}</strong>
            <small>{ru ? 'Подтверждение сразу после проверки наличия. Это учебная бронь внутри Aura Hotels. Aura не передаёт брони отелям и не списывает деньги.'
              : 'Instant confirmation subject to availability. This is a demo booking in Aura Hotels. Hotel systems are not connected and there is no charge.'}</small>
            <small>{ru ? 'Самостоятельная отмена до 14:00 мск за день до заезда. Позже отменить бронь через поддержку можно до начала дня заезда по Москве.'
              : 'Cancel online by 14:00 Moscow time the day before arrival. After that, support can cancel until the arrival day begins in Moscow.'}</small>
          </div>
          {failure && <p className="aura-booking-error" role="alert">{failure} <Link to={bookingsUrl}>{text.bookings}</Link></p>}
          <button type="submit" className="aura-button" disabled={bookingState.isLoading || (validDates && (!left || availability.isError))}>{bookingState.isLoading ? (ru ? 'Бронируем…' : 'Booking…') : text.book}</button>
        </form>
      )}
    </section>
  )
}

export function BookingList({ language, catalogUrl, accountId, today }: { language: Language, catalogUrl: string, accountId: string, today: string }) {
  const features = useFeatures()
  const text = labels[language]
  const currency = useCurrency()
  const { data = [], isError, isLoading } = useBookingsQuery(accountId, { pollingInterval: 30000, refetchOnFocus: true })
  const [cancelRemote, cancellation] = useCancelMutation()
  const [legacy, setLegacy] = useState<Booking[]>(() => {
    try { return readBookings(accountId) } catch { return [] }
  })
  const bookings = [...data, ...legacy]
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<'load' | 'save' | null>(null)
  const [cancelled, setCancelled] = useState<string | null>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const cancelTrigger = useRef<HTMLButtonElement | null>(null)
  const statusTarget = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (pending) confirmButton.current?.focus()
  }, [pending])

  useEffect(() => {
    if (cancelled) statusTarget.current?.focus()
  }, [cancelled])

  async function cancel(id: string) {
    try {
      if (legacy.some(item => item.id === id)) setLegacy(cancelBooking(accountId, id))
      else await cancelRemote(id).unwrap()
      setPending(null)
      setCancelled(id)
      setError(null)
    } catch {
      setError('save')
    }
  }

  return (
    <>
      {isLoading && <p role="status">{language === 'ru' ? 'Загрузка…' : 'Loading…'}</p>}
      {(error || isError) && <p className="aura-booking-error" role="alert">{isError ? text.unavailable : language === 'ru' ? 'Не удалось отменить бронь. Проверьте статус или свяжитесь с поддержкой.' : 'Check the booking status or contact support.'}</p>}
      {bookings.length === 0 && !error && !isLoading && !isError ? (
        <div className="aura-empty">
          <p>{text.empty}</p>
          <Link className="aura-button" to={catalogUrl}>{text.catalog}</Link>
        </div>
      ) : (
        <ul className="aura-bookings-list">
          {bookings.map(booking => (
            <li className="aura-booking-card" key={booking.id}>
              <h2 className="aura-booking-heading">{booking.hotelName}</h2>
              <span
                className="aura-booking-status"
                data-cancelled={booking.cancelled}
                tabIndex={cancelled === booking.id ? -1 : undefined}
                ref={cancelled === booking.id ? statusTarget : undefined}
              >
                {booking.status ? statusLabels[booking.status][language] : booking.cancelled ? text.cancelled : booking.checkOut <= today ? (language === 'ru' ? 'Завершена' : 'Completed') : text.active}
              </span>
              {legacy.includes(booking) && <p>{language === 'ru' ? 'Архив этого устройства' : 'Device archive'}</p>}
              <dl className="aura-booking-details">
                {!!booking.points && <div><dt>Aura Club</dt><dd>−{booking.points}</dd></div>}
                {booking.roomName && <div><dt>{text.room}</dt><dd>{booking.roomName[language]}</dd></div>}
                <div><dt>{text.number}</dt><dd>{booking.id.slice(0, 8).toUpperCase()}</dd></div>
                <div><dt>{text.checkIn}</dt><dd>{formatDate(booking.checkIn, language)}</dd></div>
                <div><dt>{text.checkOut}</dt><dd>{formatDate(booking.checkOut, language)}</dd></div>
                <div><dt>{text.guests}</dt><dd>{booking.guests}</dd></div>
                <div><dt>{text.nights}</dt><dd>{(dateTimestamp(booking.checkOut) - dateTimestamp(booking.checkIn)) / dayMs}</dd></div>
                <div><dt>{text.total}</dt><dd>{formatMoney(booking.total, language, currency)}</dd></div>
              </dl>
              <Confirmation booking={booking} language={language} />
              {booking.status === 'confirmed' && booking.checkIn > today && <p className="aura-muted">
                {booking.canCancel && booking.cancelUntil
                  ? (language === 'ru' ? 'Отмена до ' : 'Cancel by ') + booking.cancelUntil.slice(0, 10) + ' · 14:00 MSK'
                  : language === 'ru' ? 'До начала дня заезда по Москве отменить бронь можно через поддержку.' : 'Contact support to cancel before the arrival day begins in Moscow.'}
              </p>}
              {features.hotelReviews && booking.status === 'completed' && !booking.reviewId &&
                <Link className="aura-quiet-button" to={hotelUrl(booking.hotelId) + '#reviews'}>{language === 'ru' ? 'Оставить отзыв' : 'Write a review'}</Link>}
              {(booking.canCancel ?? (!booking.cancelled && booking.checkOut > today)) && (
                <div className="aura-booking-actions">
                  <button
                    className="aura-quiet-button"
                    type="button"
                    aria-expanded={pending === booking.id}
                    onClick={event => {
                      cancelTrigger.current = event.currentTarget
                      setPending(booking.id)
                      setCancelled(null)
                    }}
                  >
                    {text.cancel}
                  </button>
                  {pending === booking.id && (
                    <div className="aura-booking-confirm">
                      <p>{text.cancelPrompt}</p>
                      <button className="aura-quiet-button" ref={confirmButton} disabled={cancellation.isLoading} type="button" onClick={() => cancel(booking.id)}>
                        {text.confirmCancel}
                      </button>
                      <button className="aura-quiet-button" type="button" onClick={() => {
                        setPending(null)
                        cancelTrigger.current?.focus()
                      }}>{text.keep}</button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
