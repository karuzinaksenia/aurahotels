import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseDate, duration, emptyDates, monthGrid, shiftDay, shiftMonth, validDates } from '../src/shared/search/calendar.ts'

test('Calendar starts weeks on Monday and includes leap days', () => {
  const leap = monthGrid('2024-02-01')
  assert.equal(leap.offset, 3)
  assert.equal(leap.days.at(-1), '2024-02-29')
  assert.equal(monthGrid('2025-02-01').days.length, 28)
  assert.equal(monthGrid('2026-02-01').offset, 6)
  assert.equal(monthGrid('2026-06-01').offset, 0)
})

test('Month navigation crosses a year without skipping February', () => {
  assert.equal(shiftMonth('2026-12-31', 1), '2027-01-01')
  assert.equal(shiftMonth('2027-01-31', -1), '2026-12-01')
  assert.equal(shiftMonth('2027-01-31', 1), '2027-02-01')
  assert.equal(shiftDay('2024-03-01', -1), '2024-02-29')
})

test('Past, missing and invalid dates cannot form a stay', () => {
  const today = '2026-02-01'
  for (const checkIn of ['2026-01-31', '2026-02-29', '', 'invalid']) {
    assert.deepEqual(chooseDate(emptyDates, 'checkIn', checkIn, today), emptyDates)
    assert.equal(validDates({ checkIn, checkOut: '2026-03-02' }, today), false)
  }
  assert.equal(validDates({ checkIn: today, checkOut: today }, today), false)
  assert.equal(validDates({ checkIn: today, checkOut: '' }, today), false)
})

test('An earlier departure restarts selection and a later one completes it', () => {
  const today = '2026-12-24'
  const first = chooseDate(emptyDates, 'checkIn', '2026-12-31', today)
  const second = chooseDate(first, 'checkOut', '2026-12-30', today)
  assert.deepEqual(second, { checkIn: '2026-12-30', checkOut: '' })
  const trip = chooseDate(second, 'checkOut', '2027-01-01', today)
  assert.equal(validDates(trip, today), true)
  assert.equal(duration(trip, true), '2 ночи')
  assert.deepEqual(chooseDate(trip, 'checkIn', today, today), { checkIn: today, checkOut: '' })
})

test('Night counts use calendar days and localized plural forms', () => {
  const checkIn = '2026-03-28'
  for (const [n, unit] of [[1, 'ночь'], [2, 'ночи'], [5, 'ночей'], [11, 'ночей'], [21, 'ночь']]) {
    const dates = { checkIn, checkOut: shiftDay(checkIn, n) }
    assert.equal(duration(dates, true), n + ' ' + unit)
    assert.equal(duration(dates, false), n + (n === 1 ? ' night' : ' nights'))
  }
  assert.equal(duration(emptyDates, true), '')
})
