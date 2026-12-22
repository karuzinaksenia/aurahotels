import { StayDates } from '../../shared/search/StayDates'
import { catalogUrl as catalogPath } from '../../shared/routes'
import { useFeatures } from '../../app/config/features'
import React, { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCurrency } from '../../shared/currency/currency'
import { formatMoney } from '../../shared/currency/money'
import type { Hotel, Language } from '../../shared/hotel/catalog'
import { useAvailabilityQuery, useBookMutation } from './api'
import type { Loyalty } from '../profile/api'
import { dateTimestamp, guestsValid, localDate, nextDate, priceStay } from './bookingData'
import type { Booking, Stay } from './bookingData'
import { Confirmation } from './Confirmation'
import { labels, formatDate } from './bookingCopy'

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
