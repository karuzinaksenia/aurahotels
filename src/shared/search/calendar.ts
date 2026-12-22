import { dateTimestamp, dayMs } from '../../features/booking/bookingData'

export type Dates = { checkIn: string, checkOut: string }
export type End = keyof Dates
export const emptyDates = { checkIn: '', checkOut: '' }
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// Use calendar days in UTC so daylight-saving transitions never shorten a night.
export const shiftDay = (day: string, amount: number) => iso(dateTimestamp(day) + amount * dayMs)
export function shiftMonth(day: string, amount = 0) {
  const date = new Date(dateTimestamp(day))
  return iso(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1))
}

export function monthGrid(first: string) {
  const offset = (new Date(first).getUTCDay() + 6) % 7
  const days = (dateTimestamp(shiftMonth(first, 1)) - dateTimestamp(first)) / dayMs
  return { offset, days: Array.from({ length: days }, (_, i) => shiftDay(first, i)) }
}

export function validDates(dates: Dates, today: string) {
  return dates.checkIn >= today && dateTimestamp(dates.checkOut) > dateTimestamp(dates.checkIn)
}

export function chooseDate(dates: Dates, end: End, day: string, today: string): Dates {
  if (day < today || !Number.isFinite(dateTimestamp(day))) return dates
  if (end === 'checkOut' && dates.checkIn && day > dates.checkIn) return { ...dates, checkOut: day }
  return { checkIn: day, checkOut: '' }
}

export function duration({ checkIn, checkOut }: Dates, ru: boolean) {
  const n = (dateTimestamp(checkOut) - dateTimestamp(checkIn)) / dayMs
  if (!(n > 0)) return ''
  const form = new Intl.PluralRules(ru ? 'ru' : 'en').select(n)
  const unit = ru ? (form === 'one' ? 'ночь' : form === 'few' ? 'ночи' : 'ночей') : n === 1 ? 'night' : 'nights'
  return n + ' ' + unit
}

export function dateText(day: string) {
  return day.split('-').reverse().join('.')
}

export function parseDateText(text: string) {
  const match = /^(\d{2})\.?(\d{2})\.?(\d{4})$/.exec(text)
  if (!match) return ''
  const day = match[3] + '-' + match[2] + '-' + match[1]
  return Number.isFinite(dateTimestamp(day)) ? day : ''
}

// Insert separators as digits are appended. Leave partial edits intact for the caret.
export function maskDate(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 8)
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.')
}
