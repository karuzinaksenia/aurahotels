import React, { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCurrency } from './aura-currency'
import { formatMoney } from './aura-money'
import type { Hotel, Language } from './aura-catalog'

import { bookingKey, cancelBooking, dateTimestamp, dayMs, guestsValid, localDate, nextDate, priceStay, readBookings, saveBookings } from './aura-booking-data'
import type { Booking, Stay } from './aura-booking-data'

const labels = {
  ru: {
    book: 'Забронировать', title: 'Выберите даты', checkIn: 'Заезд', checkOut: 'Выезд',
    guests: 'Гости', nightly: 'За ночь', total: 'Итого',
    arrivalError: 'Выберите сегодняшнюю или более позднюю дату заезда.',
    departureError: 'Дата выезда должна быть позже даты заезда.',
    guestsError: 'Укажите число гостей в пределах вместимости номера.',
    storageError: 'Не удалось сохранить изменения. Проверьте настройки браузера и попробуйте снова.',
    unavailable: 'Не удалось открыть список бронирований в этом браузере.',
    confirmed: 'Бронирование создано', bookings: 'Мои бронирования',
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
    storageError: 'Your changes could not be saved. Check your browser settings and try again.',
    unavailable: 'Bookings could not be opened in this browser.',
    confirmed: 'Booking created', bookings: 'My bookings',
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

export function BookingForm({
  hotel,
  language,
  today: configuredToday,
  initialValues,
  initialRoom,
  bookingsUrl,
  accountId,
}: {
  hotel: Hotel,
  language: Language,
  today?: string,
  initialValues?: Partial<Stay>,
  initialRoom?: string | null,
  bookingsUrl: string,
  accountId: string,
}) {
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
    hotel.rooms?.filter(room => room.maxGuests >= guests).sort((a, b) => a.price - b.price)[0]?.id ?? hotel.rooms?.[0]?.id)
  const room = hotel.rooms?.find(room => room.id === roomId)
  const capacity = room?.maxGuests ?? hotel.maxGuests
  const rate = room?.price ?? hotel.price
  const [submitted, setSubmitted] = useState(false)
  const [saved, setSaved] = useState<Booking | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  const { arrivalError, departureError, guestsError, total } = priceStay({ checkIn, checkOut, guests }, today, capacity, rate)
  const arrivalInput = useRef<HTMLInputElement>(null)
  const departureInput = useRef<HTMLInputElement>(null)
  const guestsInput = useRef<HTMLInputElement>(null)
  const successMessage = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (saved) successMessage.current?.focus()
  }, [saved])

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setUnavailable(false)

    const invalidField = arrivalError ? arrivalInput : departureError ? departureInput : guestsError ? guestsInput : null
    if (invalidField) {
      invalidField.current?.focus()
      return
    }

    const booking: Booking = {
      id: Array.from(crypto.getRandomValues(new Uint32Array(2)), part => part.toString(16).padStart(8, '0')).join(''),
      hotelId: hotel.id,
      hotelName: hotel.name,
      roomName: room?.name,
      checkIn,
      checkOut,
      guests,
      total,
      cancelled: false,
    }

    try {
      saveBookings(accountId, [booking, ...readBookings(accountId)])
      setSaved(booking)
    } catch {
      setUnavailable(true)
    }
  }

  return (
    <section className="aura-booking-panel" aria-labelledby={formId}>
      <h2 id={formId} ref={successMessage} tabIndex={saved ? -1 : undefined} className="aura-booking-heading">
        {saved ? text.confirmed : text.title}
      </h2>
      {saved ? (
        <div className="aura-booking-success">
          <p>{text.number}: <strong>{saved.id.slice(0, 8).toUpperCase()}</strong></p>
          <Link className="aura-button" to={bookingsUrl}>{text.bookings}</Link>
        </div>
      ) : (
        <form className="aura-booking-form" onSubmit={submit} noValidate>
          {hotel.rooms && <label className="aura-booking-room">
            {text.room}
            <select value={roomId} onChange={event => setRoomId(event.target.value)}>
              {hotel.rooms.map(option => <option key={option.id} value={option.id}>
                {option.name[language]} · {formatMoney(option.price, language, currency)} · {text.capacity} {option.maxGuests}
              </option>)}
            </select>
          </label>}
          <div className="aura-booking-fields">
            <label>
              <span>{text.checkIn}</span>
              <input
                ref={arrivalInput}
                type="date"
                name="checkIn"
                min={today}
                value={checkIn}
                onChange={event => {
                  const value = event.target.value
                  setCheckIn(value)
                  if (Number.isFinite(dateTimestamp(value)) && value >= checkOut) setCheckOut(nextDate(value))
                }}
                aria-invalid={submitted && arrivalError}
                aria-describedby={submitted && arrivalError ? formId + '-arrival' : undefined}
                required
              />
              {submitted && arrivalError && <span className="aura-booking-error" id={formId + '-arrival'}>{text.arrivalError}</span>}
            </label>
            <label>
              <span>{text.checkOut}</span>
              <input
                ref={departureInput}
                type="date"
                name="checkOut"
                min={Number.isFinite(dateTimestamp(checkIn)) ? nextDate(checkIn) : today}
                value={checkOut}
                onChange={event => setCheckOut(event.target.value)}
                aria-invalid={submitted && departureError}
                aria-describedby={submitted && departureError ? formId + '-departure' : undefined}
                required
              />
              {submitted && departureError && <span className="aura-booking-error" id={formId + '-departure'}>{text.departureError}</span>}
            </label>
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
          <div className="aura-booking-total" aria-live="polite">
            <span>{text.nightly} {formatMoney(rate, language, currency)}</span>
            {!arrivalError && !departureError && <strong>{text.total} {formatMoney(total, language, currency)}</strong>}
          </div>
          {unavailable && <p className="aura-booking-error" role="alert">{text.storageError}</p>}
          <button type="submit" className="aura-button">{text.book}</button>
        </form>
      )}
    </section>
  )
}

export function BookingList({ language, catalogUrl, accountId }: { language: Language, catalogUrl: string, accountId: string }) {
  const text = labels[language]
  const currency = useCurrency()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<'load' | 'save' | null>(null)
  const [cancelled, setCancelled] = useState<string | null>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const cancelTrigger = useRef<HTMLButtonElement | null>(null)
  const statusTarget = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    function refresh() {
      try {
        setBookings(readBookings(accountId))
        setError(null)
      } catch {
        setError('load')
      }
    }

    function sync(event: StorageEvent) {
      if (event.key === bookingKey(accountId) || event.key === null) refresh()
    }

    refresh()
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [accountId])

  useEffect(() => {
    if (pending) confirmButton.current?.focus()
  }, [pending])

  useEffect(() => {
    if (cancelled) statusTarget.current?.focus()
  }, [cancelled])

  function cancel(id: string) {
    try {
      setBookings(cancelBooking(accountId, id))
      setPending(null)
      setCancelled(id)
      setError(null)
    } catch {
      setError('save')
    }
  }

  return (
    <>
      {error && <p className="aura-booking-error" role="alert">{error === 'load' ? text.unavailable : text.storageError}</p>}
      {bookings.length === 0 && !error ? (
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
                {booking.cancelled ? text.cancelled : text.active}
              </span>
              <dl className="aura-booking-details">
                {booking.roomName && <div><dt>{text.room}</dt><dd>{booking.roomName[language]}</dd></div>}
                <div><dt>{text.number}</dt><dd>{booking.id.slice(0, 8).toUpperCase()}</dd></div>
                <div><dt>{text.checkIn}</dt><dd>{formatDate(booking.checkIn, language)}</dd></div>
                <div><dt>{text.checkOut}</dt><dd>{formatDate(booking.checkOut, language)}</dd></div>
                <div><dt>{text.guests}</dt><dd>{booking.guests}</dd></div>
                <div><dt>{text.nights}</dt><dd>{(dateTimestamp(booking.checkOut) - dateTimestamp(booking.checkIn)) / dayMs}</dd></div>
                <div><dt>{text.total}</dt><dd>{formatMoney(booking.total, language, currency)}</dd></div>
              </dl>
              {!booking.cancelled && (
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
                      <button className="aura-quiet-button" ref={confirmButton} type="button" onClick={() => cancel(booking.id)}>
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
