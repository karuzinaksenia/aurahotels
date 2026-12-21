import type { Room } from './aura-catalog'

export type Stay = { checkIn: string, checkOut: string, guests: number }
export const statusLabels = {
  confirmed: { ru: 'Подтверждена', en: 'Confirmed' },
  checkedIn: { ru: 'Гость заселён', en: 'Checked in' },
  completed: { ru: 'Завершена', en: 'Completed' },
  cancelled: { ru: 'Отменена', en: 'Cancelled' },
  rejected: { ru: 'Отклонена', en: 'Declined' },
}
export type Status = keyof typeof statusLabels
export type Booking = Stay & {
  paymentMethod?: 'pay_at_property',
  confirmationEmail?: 'off' | 'queued' | 'accepted' | 'failed' | 'skipped',
  roomId?: string, status?: Status, canCancel?: boolean, cancelUntil?: string, reviewId?: string,
  id: string,
  hotelId: string,
  hotelName: string,
  roomName?: Room['name'],
  total: number,
  points?: number,
  discount?: number,
  cancelled: boolean,
}

export const bookingKey = (accountId: string) => 'aura-bookings-v1:' + accountId
export const dayMs = 24 * 60 * 60 * 1000

export function dateTimestamp(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return NaN
  return new Date(timestamp).toISOString().slice(0, 10) === value ? timestamp : NaN
}

export function localDate() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date())
}

export function nextDate(value: string) {
  return new Date(dateTimestamp(value) + dayMs).toISOString().slice(0, 10)
}

export function guestsValid(guests: unknown): guests is number {
  return typeof guests === 'number' && Number.isInteger(guests) && guests >= 1 && guests <= 6
}

function isBooking(entry: unknown): entry is Booking {
  if (!entry || typeof entry !== 'object') return false
  const booking = entry as Partial<Booking>
  return (
    typeof booking.id === 'string' &&
    typeof booking.hotelId === 'string' &&
    typeof booking.hotelName === 'string' &&
    (booking.roomName === undefined || (typeof booking.roomName?.ru === 'string' && typeof booking.roomName?.en === 'string')) &&
    typeof booking.checkIn === 'string' &&
    Number.isFinite(dateTimestamp(booking.checkIn)) &&
    typeof booking.checkOut === 'string' &&
    dateTimestamp(booking.checkOut) > dateTimestamp(booking.checkIn) &&
    typeof booking.guests === 'number' &&
    guestsValid(booking.guests) &&
    typeof booking.total === 'number' &&
    Number.isFinite(booking.total) &&
    typeof booking.cancelled === 'boolean'
  )
}

export function readBookings(accountId: string): Booking[] {
  const saved = localStorage.getItem(bookingKey(accountId))
  if (!saved) return []
  const parsed: unknown = JSON.parse(saved)
  if (!Array.isArray(parsed)) throw new Error('Invalid booking storage')
  return parsed.filter(isBooking)
}

export function saveBookings(accountId: string, bookings: Booking[]) {
  localStorage.setItem(bookingKey(accountId), JSON.stringify(bookings))
}

export function cancelBooking(accountId: string, id: string) {
  const updated = readBookings(accountId).map(booking => (
    booking.id === id ? { ...booking, cancelled: true } : booking
  ))
  saveBookings(accountId, updated)
  return updated
}

export function priceStay(stay: Stay, today: string, capacity: number, rate: number) {
  const nights = (dateTimestamp(stay.checkOut) - dateTimestamp(stay.checkIn)) / dayMs
  const arrivalError = !Number.isFinite(dateTimestamp(stay.checkIn)) || stay.checkIn < today
  const departureError = !Number.isFinite(dateTimestamp(stay.checkOut)) || (!arrivalError && nights <= 0)
  const guestsError = !guestsValid(stay.guests) || stay.guests > capacity
  return { arrivalError, departureError, guestsError, total: rate * nights }
}
