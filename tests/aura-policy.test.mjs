import test from 'node:test'
import assert from 'node:assert/strict'
import { policyFor } from '../stubs/api/feature-policy.js'

test('aiagent controls the assistant, with old keys only used on legacy builds', () => {
  const off = { on: false, value: 'true' }
  const on = { on: true, value: 'true' }
  assert.equal(policyFor({ aiagent: off, aiConcierge: on }).aiagent, false)
  assert.equal(policyFor({ aiagent: on, aiConcierge: off }).aiagent, true)
  assert.equal(policyFor({ aiagent: { on: true, value: 'false' } }).aiagent, false)
  assert.equal(policyFor({ aiConcierge: off }).aiagent, false)
  assert.equal(policyFor().aiagent, true)
})

import { createSource, parseStand, blocked } from '../stubs/api/stand-policy.js'
import { membership } from '../stubs/api/loyalty.js'

const fixture = (version = '0.4.0') => `<script>fireapp({
  apps: {"she-wolves":{"version":"${version}","name":"aurahotels"}},
  config: {"she-wolves.api":"/api","she-wolves.birthdayBonusAmount":"4200",
    "she-wolves.birthdayDaysBefore":"2","she-wolves.birthdayDaysAfter":"0","other.birthdayBonusAmount":"7000"},
  features: {"other":{"booking":{"on":false}},"she-wolves":{"aiagent":{"value":"false","on":true},"aiConcierge":{"on":true}}}
})</script>`

test('only the Aura policy sets asymmetric dates and annual balance including prior spending', () => {
  const policy = parseStand(fixture())
  assert.equal(policy.aiagent, false)
  assert.equal(policy.booking, true)
  const club = date => membership('2000-01-01', date, 3, () => 400, policy)
  assert.equal(club('2026-12-29').points, 0)
  assert.equal(club('2026-12-30').points, 3800)
  assert.equal(club('2027-01-01').points, 3800)
  assert.equal(club('2027-01-02').points, 0)
  assert.equal(parseStand(fixture('0.3.0')).aiagent, true)
})

test('invalid parameters revert to documented safe defaults and HTML is never executed', () => {
  assert.throws(() => parseStand('<script>fireapp({config:{},features:{evil:run()}})</script>'))
  assert.deepEqual(policyFor({}, {birthdayBonusAmount: '-4', birthdayDaysBefore: '200', birthdayDaysAfter: ''}), policyFor())
})

test('disabling birthday gifts keeps tiers, disabling the club removes both', () => {
  const club = flags => membership('1990-04-04', '2026-04-04', 11, () => 0, policyFor(flags))
  const off = { on: false }
  assert.equal(club({ birthdayBonus: off }).discount, 10)
  assert.equal(club({ birthdayBonus: off }).points, 0)
  assert.equal(club({ loyaltyProgram: off }).discount, 0)
  assert.equal(club({ loyaltyProgram: off }).gift, null)
})

test('feature controls reject new actions and keep booking history and cancellation accessible', () => {
  const off = { on: false }
  const policy = policyFor({ aiagent: off, hotelReviews: off, booking: off, supportChat: off })
  for (const path of ['/assistant', '/accounts/bookings', '/hotels/test/reviews', '/support/messages', '/admin/reviews', '/admin/support']) {
    assert.ok(blocked(path, 'POST', policy), path)
    assert.ok(!blocked(path, 'POST', policyFor()), path)
  }
  assert.ok(!blocked('/accounts/bookings', 'GET', policy))
  assert.ok(!blocked('/accounts/bookings/id/cancel', 'POST', policy))
  assert.ok(!blocked('/accounts/login', 'POST', policy))
})

test('concurrent reads share a request, failed refresh keeps previous settings and retries', async () => {
  let count = 0, now = 0
  const read = createSource(async () => ++count === 2 ? 'unavailable' : fixture(), () => now)
  await Promise.all([read(), read(), read()])
  assert.equal(count, 1)
  now += 31000
  assert.equal((await read()).source, 'cached')
  assert.equal((await read()).policy.birthdayBonusAmount, 4200)
  now += 16000
  assert.equal((await read()).source, 'brojs')
  assert.equal(count, 3)
})
