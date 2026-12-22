import { message as confirmationMessage } from '../../../stubs/api/booking/booking-confirmation'
import React from 'react'
import { formatMoney } from '../../shared/currency/money'
import type { Language } from '../../shared/hotel/catalog'
import type { Booking } from './bookingData'

export function Confirmation({ booking, language }: { booking: Booking, language: Language }) {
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
