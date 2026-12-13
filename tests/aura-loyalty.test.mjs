import test from 'node:test'
import assert from 'node:assert/strict'
import { membership } from '../stubs/api/loyalty.js'

test('gift includes both boundaries and uses the anniversary year across New Year', () => {
  const points = date => membership('2000-01-02', date, 0, year => year === 2027 ? 400 : 0).points
  assert.equal(points('2026-12-25'), 0)
  assert.equal(points('2026-12-26'), 2600)
  assert.equal(points('2027-01-02'), 2600)
  assert.equal(points('2027-01-09'), 2600)
  assert.equal(points('2027-01-10'), 0)
  assert.equal(membership('2000-12-31', '2027-01-07', 0, () => 0).points, 3000)
})

test('leap birthdays use Feb 28 only in a common year', () => {
  const gift = date => membership('2004-02-29', date, 0, () => 0).gift
  assert.equal(gift('2027-02-01').from, '2027-02-21')
  assert.equal(gift('2028-02-01').from, '2028-02-22')
})

test('tiers count completed stays and no birthday gives no points', () => {
  const club = n => membership('', '2026-02-01', n, () => 0)
  assert.equal(club(0).points, 0)
  assert.equal(club(2).level, 'Classic')
  assert.equal(club(3).discount, 5)
  assert.equal(club(9).level, 'Silver')
  assert.equal(club(10).discount, 10)
  assert.equal(club(10).level, 'Gold')
})
