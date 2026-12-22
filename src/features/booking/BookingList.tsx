import { hotelUrl } from '../../shared/routes'
import { useFeatures } from '../../app/config/features'
import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCurrency } from '../../shared/currency/currency'
import { formatMoney } from '../../shared/currency/money'
import type { Language } from '../../shared/hotel/catalog'
import { useBookingsQuery, useCancelMutation } from './api'
import { statusLabels, dateTimestamp, dayMs, readBookings, cancelBooking } from './bookingData'
import type { Booking } from './bookingData'
import { Confirmation } from './Confirmation'
import { labels, formatDate } from './bookingCopy'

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
