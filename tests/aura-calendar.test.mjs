import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseDate, dateText, duration, emptyDates, maskDate, monthGrid, parseDateText, shiftDay, shiftMonth, validDates } from '../src/shared/search/calendar.ts'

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

test('Manual input supports eight digits or a formatted date with leading zeros', () => {
  assert.equal(maskDate('01'), '01')
  assert.equal(maskDate('010'), '01.0')
  assert.equal(maskDate('01.02.2028'), '01.02.2028')
  assert.equal(maskDate('01022028'), '01.02.2028')
  assert.equal(parseDateText('01022028'), '2028-02-01')
  assert.equal(parseDateText(dateText('2028-02-29')), '2028-02-29')
  assert.equal(dateText(''), '')
})

test('Incomplete dates and non-existent days cannot be applied', () => {
  for (const text of ['', '01.01.20', '00.03.2027', '31.04.2027', '29.02.2027', '08132027']) {
    assert.equal(parseDateText(text), '')
  }
  const checkIn = parseDateText('13.12.2027')
  for (const text of ['13.12.2027', '12.12.2027', '']) {
    assert.equal(validDates({ checkIn, checkOut: parseDateText(text) }, '2026-12-18'), false)
  }
})
