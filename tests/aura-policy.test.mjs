import test from 'node:test'
import assert from 'node:assert/strict'
import { policyFor } from '../stubs/api/feature-policy.js'

test('aiagent controls the assistant, with old keys only used on legacy builds', () => {
  const off = { on: false, value: 'true' }
  const on = { on: true, value: 'true' }
  assert.equal(policyFor({ aiagent: off, aiConcierge: on }).aiagent, false)
  assert.equal(policyFor({ aiagent: on, aiConcierge: off }).aiagent, true)
  assert.equal(policyFor({ aiagent: { on: true, value: 'false' } }).aiagent, true)
  assert.equal(policyFor({ aiConcierge: off }).aiagent, false)
  assert.equal(policyFor().aiagent, true)
})

import { createSource, parseStand, blocked } from '../stubs/api/stand-policy.js'
import { membership } from '../stubs/api/loyalty.js'

const fixture = (version = '0.4.0') => `<script>fireapp({
  apps: {"she-wolves":{"version":"${version}","name":"aurahotels"}},
  config: {"she-wolves.api":"/api","she-wolves.birthdayBonusAmount":"4200",
    "she-wolves.birthdayDaysBefore":"2","she-wolves.birthdayDaysAfter":"0","other.birthdayBonusAmount":"7000"},
  features: {"other":{"booking":{"on":false}},"she-wolves":{"booking":{"on":true},"loyaltyProgram":{"on":true},"birthdayBonus":{"on":true},"aiagent":{"value":"true","on":false},"aiConcierge":{"on":true}}}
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
  assert.equal(parseStand(fixture('0.3.0')).aiagent, false)
  assert.equal(parseStand(fixture('0.3.0').replace('"aiagent":{"value":"true","on":false},', '')).aiagent, true)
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
  assert.equal((await read()).ageMs, 31000)
  assert.equal((await read()).policy.birthdayBonusAmount, 4200)
  now += 16000
  assert.equal((await read()).source, 'brojs')
  assert.equal(count, 3)
})

const published = flags => parseStand(`<script>fireapp({
  config: {"she-wolves.api":"/api","she-wolves.birthdayBonusAmount":"4200"},
  features: ${JSON.stringify({ 'she-wolves': flags })}
})</script>`)
const on = { on: true, value: 'true' }
const off = { on: false, value: 'true' }

test('a guest chat needs both switches even when BroJS omits disabled keys or sends stale values', () => {
  for (const flags of [{}, { aiagent: on }, { supportChat: on, aiConcierge: on },
    { aiagent: off, supportChat: on }, { aiagent: on, supportChat: off },
    { aiagent: { on: 'false' }, supportChat: on }]) {
    const policy = published(flags)
    assert.equal(policy.chatAvailable, false)
    for (const path of ['/support', '/support/handoff', '/support/messages']) {
      assert.equal(blocked(path, path === '/support' ? 'GET' : 'POST', policy), true)
    }
  }
  assert.equal(published({ aiagent: on, supportChat: on }).chatAvailable, true)
  assert.equal(blocked('/admin/support', 'GET', published({ aiagent: off, supportChat: on })), false)
  assert.equal(published({}).booking, false)
  assert.equal(published(undefined).birthdayBonus, false)
})

test('enabled loyalty JSON overrides config per field, without switching on other features', () => {
  const value = JSON.stringify({ birthdayBonusAmount: 300000, birthdayDaysBefore: 0, birthdayDaysAfter: 9, aiagent: true, on: false })
  const policy = published({ loyaltyProgram: { on: true, value }, birthdayBonus: on })
  assert.equal(policy.aiagent, false)
  assert.equal(policy.birthdayBonus, true)
  const club = date => membership('2000-05-01', date, 0, () => 600, policy)
  assert.equal(club('2026-04-30').points, 0)
  assert.equal(club('2026-05-10').points, 299400)
  assert.equal(club('2026-05-11').points, 0)
  assert.equal(published({ loyaltyProgram: { on: false, value }, birthdayBonus: on }).birthdayBonus, false)
  assert.equal(published({ loyaltyProgram: on, birthdayBonus: { on: false, value } }).birthdayBonus, false)
  assert.equal(published({ loyaltyProgram: { on: true, value }, birthdayBonus: { on: true, value: { birthdayBonusAmount: 5000 } } }).birthdayBonusAmount, 5000)
})

test('invalid feature data falls back per field. Large bonuses use the same limit as booking', () => {
  const config = raw => policyFor({}, { birthdayBonusAmount: raw })
  assert.equal(config('300000').birthdayBonusAmount, 300000)
  assert.equal(config(1000001).birthdayBonusAmount, 3000)
  for (const value of ['{', '[]', 'null', 'true', '{"birthdayBonusAmount":[4400]}', '{"birthdayBonusAmount":0}', '{"birthdayBonusAmount":1000001}']) {
    assert.equal(published({ loyaltyProgram: { on: true, value }, birthdayBonus: on }).birthdayBonusAmount, 4200)
  }
})

test('cold start without BroJS cannot open a chat, a retry restores the switched-on chat', async () => {
  let now = 0
  const read = createSource(async () => now ? fixture().replace('"aiagent":{"value":"true","on":false}', '"aiagent":{"on":true},"supportChat":{"on":true}') : '', () => now)
  assert.equal((await read()).policy.chatAvailable, false)
  now = 15000
  assert.equal((await read()).policy.chatAvailable, true)
})

test('AI generation bypasses a warm enabled snapshot and fails closed on upstream errors', async () => {
  const live = fixture().replaceAll('"on":false', '"on":true')
  let html = live
  const read = createSource(async () => html, () => 10)
  assert.equal((await read()).policy.aiagent, true)
  html = fixture()
  assert.equal((await read(true)).policy.aiagent, false)
  html = live
  const other = createSource(async () => html, () => 10)
  assert.equal((await other()).policy.aiagent, true)
  html = ''
  const stale = await other(true)
  assert.equal(stale.policy.aiagent, false)
  assert.equal(stale.policy.chatAvailable, false)
  assert.equal(stale.policy.booking, true)
})
