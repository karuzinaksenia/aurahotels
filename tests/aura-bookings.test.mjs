import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bookingKey, cancelBooking, nextDate, priceStay, readBookings, saveBookings } from '../src/aura-booking-data.ts'

const stay = { checkIn: '2026-12-10', checkOut: '2026-12-13', guests: 2 }

test('calculates the stay at the nightly rate for the selected room', () => {
  assert.deepEqual(priceStay(stay, '2026-12-10', 2, 187200), {
    arrivalError: false, departureError: false, guestsError: false, total: 561600,
  })
})

test('rejects past arrivals, impossible dates, and non-positive stays', () => {
  assert.equal(priceStay(stay, '2026-12-11', 2, 1).arrivalError, true)
  assert.equal(priceStay({ ...stay, checkIn: '2026-02-29' }, '2026-01-01', 2, 1).arrivalError, true)
  assert.equal(priceStay({ ...stay, checkOut: stay.checkIn }, stay.checkIn, 2, 1).departureError, true)
  assert.equal(priceStay({ ...stay, checkOut: '2026-11-30' }, stay.checkIn, 2, 1).departureError, true)
  assert.equal(nextDate('2028-02-29'), '2028-03-01')
})

test('validates the guest count against the selected room capacity', () => {
  for (const guests of [0, 1.5, 3]) {
    assert.equal(priceStay({ ...stay, guests }, stay.checkIn, 2, 1).guestsError, true)
  }
  assert.equal(priceStay({ ...stay, guests: 3 }, stay.checkIn, 3, 1).guestsError, false)
})

function mockStorage(t) {
  const values = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
}

const booking = { ...stay, id: 'test-booking', hotelId: 'ritz-paris', hotelName: 'Ritz Paris', total: 561600, cancelled: false }

test('cancellation is persistent, account-specific and safe to repeat', (t) => {
  mockStorage(t)
  saveBookings('guest-1', [booking, { ...booking, id: 'second-booking' }])
  saveBookings('guest-2', [booking])
  const cancelled = { ...booking, cancelled: true }
  assert.deepEqual(cancelBooking('guest-1', booking.id)[0], cancelled)
  assert.deepEqual(cancelBooking('guest-1', booking.id), readBookings('guest-1'))
  assert.equal(readBookings('guest-1')[1].cancelled, false)
  assert.equal(readBookings('guest-2')[0].cancelled, false)
})

test('loads older bookings without a room name and skips invalid records', (t) => {
  mockStorage(t)
  localStorage.setItem(bookingKey('guest-1'), JSON.stringify([booking, { ...booking, checkOut: 'invalid' }]))
  assert.deepEqual(readBookings('guest-1'), [booking])
  assert.deepEqual(readBookings('guest-2'), [])
})
