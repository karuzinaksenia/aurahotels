import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { randomUUID, scryptSync } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const dir = mkdtempSync(join(tmpdir(), 'aura-db-'))
const pg = process.env.AURA_TEST_POSTGRES
if (pg && !/^postgresql:\/\/[^/]+@127\.0\.0\.1:\d+\/aura_test_[a-z0-9]+$/.test(pg)) throw new Error('Use an isolated local test database')
process.env.DATABASE_URL = pg || ''
process.env.AURA_DATA_DIR = dir
process.env.AURA_WEB_ORIGIN = 'https://ift-1.brojs.ru'
const guest = { name: 'Test Guest', email: 'guest@example.org', password: 'a-test-pass-12345' }
const admin = { email: 'staff@example.org', password: 'another-test-456' }
const legacy = { salt: 'tmp', passwordHash: scryptSync(guest.password, 'tmp', 64).toString('hex') }
writeFileSync(join(dir,'accounts.json'), JSON.stringify([{ ...legacy, id: randomUUID(), name: 'Test', email: 'old@example.org' }]))
mkdirSync(join(dir,'admins'))
let url, server
async function start() {
  server = require('../server').listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = 'http://127.0.0.1:' + server.address().port + '/api'
}
async function stop() {
  await new Promise(resolve => server.close(resolve))
  await require('../stubs/api/database').db.close()
  for (const key of Object.keys(require.cache)) if (key.includes('/stubs/api/') || key === require.resolve('../server')) delete require.cache[key]
}
before(start)
after(async () => { await stop(); rmSync(dir, { recursive: true, force: true }) })

function device() {
  const cookies = new Map()
  return async (path, status, body, method = body ? 'POST' : 'GET') => {
    const response = await fetch(url + path, { method, headers: {
      'content-type': 'application/json', cookie: [...cookies.values()].join('; '),
    }, body: JSON.stringify(body) })
    for (const cookie of response.headers.getSetCookie()) {
      assert.match(cookie, /HttpOnly/i)
      cookies.set(cookie.split('=')[0], cookie.split(';')[0])
    }
    const result = await response.json()
    assert.ok([status].flat().includes(response.status), path + ' HTTP ' + response.status + ' ' + (result?.error || ''))
    return result
  }
}

test('migrates an existing JSON account and rejects duplicate email', { skip: !!pg }, async () => {
  const client = device()
  const old = await client('/accounts/login', 200, { ...guest, email: 'old@example.org' })
  assert.equal(old.name, 'Test')
  assert.equal(old.passwordHash, undefined)
  await client('/accounts/register', 409, { ...guest, email: 'OLD@example.org' })
})

test('two devices, independent logout, session and profile survive database reopen', async () => {
  const a = device(), b = device(), anonymous = device()
  const user = await a('/accounts/register', 201, guest)
  await b('/accounts/login', 401, { ...guest, password: 'incorrect' })
  const second = await b('/accounts/login', 200, guest)
  assert.equal(second.id, user.id)
  const data = { name: 'Ирина', city: 'Казань', birthday: '1996' + user.today.slice(4), avatar: '' }
  await a('/accounts/profile', 400, { ...data, birthday: '2021-02-29' }, 'PUT')
  await anonymous('/accounts/profile', 401, data, 'PUT')
  await a('/accounts/profile', 200, data, 'PUT')
  await a('/accounts/favorites/ritz-paris', 200, { saved: true }, 'PUT')
  await a('/accounts/favorites/import', 400, { owner: 'other', ids: ['ritz-london'] })
  await a('/accounts/favorites/import', 200, { owner: user.id, ids: ['ritz-london', 'ritz-london', 'no-hotel'] })
  await a('/accounts/logout', 200, {})
  assert.equal(await a('/accounts/session', 200), null)
  await stop()
  await start()
  const profile = await b('/accounts/session', 200)
  assert.equal(profile.city, data.city)
  assert.deepEqual(profile.favorites.sort(), ['ritz-london', 'ritz-paris'])
  assert.equal(profile.loyalty.points, 3000)
})

test('server prices bookings, prevents duplicate spending and refunds only to the owner', async () => {
  const a = device(), other = device()
  const user = await a('/accounts/login', 200, guest)
  const next = new Date(Date.parse(user.today) + 86400000).toISOString().slice(0, 10)
  const stay = { id: randomUUID(), hotelId: 'ritz-paris', roomId: 'standard', checkIn: user.today,
    checkOut: next, guests: 2, total: 153000, points: 3000 }
  await a('/accounts/bookings', 409, { ...stay, total: 1 })
  await a('/accounts/bookings', 400, { ...stay, guests: 6 })
  const booking = await a('/accounts/bookings', 201, stay)
  await a('/accounts/bookings', 201, stay)
  await a('/accounts/bookings', 409, { ...stay, id: randomUUID() })
  const b = device()
  await b('/accounts/login', 200, guest)
  assert.equal((await b('/accounts/session', 200)).loyalty.points, 0)
  assert.equal((await b('/accounts/bookings', 200)).length, 1)
  await b('/accounts/profile', 409, { name: guest.name, city: '', birthday: '', avatar: '' }, 'PUT')
  await other('/accounts/register', 201, { ...guest, email: 'someone@example.org' })
  assert.deepEqual(await other('/accounts/bookings', 200), [])
  const cancel = '/accounts/bookings/' + booking.id + '/cancel'
  await other(cancel, 404, {})
  await b(cancel, 200, {})
  assert.equal((await a('/accounts/session', 200)).loyalty.points, 3000)
})

test('admin invitation is bound to email, consumed once and isolated from guest sessions', async () => {
  const a = device(), b = device()
  await a('/accounts/login', 200, guest)
  await a('/admin/hotels', 401, {})
  const code = await require('../stubs/api/admin-accounts').invite(admin.email)
  await a('/admin/register', 403, { ...guest, code })
  await a('/admin/register', 201, { ...admin, code })
  await b('/admin/register', 403, { ...admin, code })
  await b('/admin/login', 200, admin)
  await a('/admin/logout', 200, {})
  assert.equal((await a('/admin/session', 200)).signedIn, false)
  assert.equal((await b('/admin/session', 200)).signedIn, true)
  assert.equal((await a('/accounts/session', 200)).email, guest.email)
  assert.equal(await b('/accounts/session', 200), null)
})

test('only the configured web origin may use the credentialed API', async () => {
  const origin = process.env.AURA_WEB_ORIGIN
  const allowed = await fetch(url + '/accounts/profile', { method: 'OPTIONS', headers: { origin } })
  assert.equal(allowed.headers.get('access-control-allow-origin'), origin)
  assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true')
  const denied = await fetch(url + '/accounts/logout', { method: 'POST', headers: { origin: 'https://example.org' } })
  assert.equal(denied.status, 403)
})

test('parallel bookings cannot redeem the same birthday points twice', async () => {
  const a = device(), b = device()
  const profile = { ...guest, email: 'parallel@example.org' }
  const user = await a('/accounts/register', 201, profile)
  await a('/accounts/profile', 200, { name: guest.name, city: '', birthday: '2000' + user.today.slice(4), avatar: '' }, 'PUT')
  await b('/accounts/login', 200, profile)
  const book = client => client('/accounts/bookings', [201,409], {
    id: randomUUID(), hotelId: 'ritz-paris', roomId: 'standard', checkIn: user.today,
    checkOut: new Date(Date.parse(user.today) + 86400000).toISOString().slice(0, 10),
    guests: 1, total: 153000, points: 3000,
  })
  const results = await Promise.all([book(a), book(b)])
  assert.equal(results.filter(r => r.error === 'stale').length, 1)
  assert.equal((await b('/accounts/bookings', 200)).length, 1)
})

test('hotel photos, ratings, support and admin replies survive restart', async () => {
  const visitor = device(), staff = device()
  assert.equal((await visitor('/health', 200)).database, pg ? 'postgres' : 'sqlite')
  await staff('/admin/login', 200, admin)
  const name = { ru: 'Тест', en: 'Test' }
  const photo = 'data:image/jpeg;base64,' + Buffer.from([255,216,255,255,217]).toString('base64')
  const hotel = await staff('/admin/hotels', 201, {
    name: 'Test', cityRu: 'Казань', cityEn: 'Kazan', country: 'RU', stars: 4, amenities: [],
    description: name, type: 'hotel', distance: 1, rooms: [{ name, price: 1800, maxGuests: 2, amenities: [] }], photo,
  })
  const path = '/hotels/' + hotel.id + '/reviews'
  const review = await visitor(path, 201, { id: randomUUID(), rating: 5, message: 'Отлично', images: [] })
  await staff('/admin/reviews/' + hotel.id + '/' + review.id + '/reply', 200, { text: 'Спасибо' })
  const ticket = await visitor('/support/messages', 200, { id: randomUUID(), language: 'ru', text: 'Оператор' })
  await staff('/admin/support/' + ticket.id + '/reply', 200, { text: 'Здравствуйте' })
  await stop()
  await start()
  const image = await fetch(new URL(hotel.photo, url))
  assert.equal(image.headers.get('content-type'), 'image/jpeg')
  assert.equal(Buffer.from(await image.arrayBuffer()).toString('base64'), photo.split(',')[1])
  assert.equal((await visitor('/hotels/ratings', 200))[hotel.id].rating, 5)
  assert.equal((await visitor(path, 200))[0].reply.text, 'Спасибо')
  assert.equal((await visitor('/support', 200)).messages.at(-1).text, 'Здравствуйте')
  assert.equal(await device()('/support', 200), null)
})

test('HTTPS cross-site sessions for IFT-1 use secure partitioned cookies', async () => {
  process.env.AURA_CROSS_SITE = '1'
  try {
    const login = await fetch(url + '/accounts/login', { method: 'POST',
      headers: { origin: process.env.AURA_WEB_ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify(guest) })
    assert.equal(login.status, 200)
    const cookie = login.headers.get('set-cookie')
    for (const attr of ['Secure', 'HttpOnly', 'Partitioned', 'SameSite=None', 'Path=/api']) assert.ok(cookie.includes(attr), attr)
  } finally { delete process.env.AURA_CROSS_SITE }
})

test('blocked cookies: tab sessions are role-bound, origin-bound and revoked on logout', async () => {
  process.env.AURA_CROSS_SITE = '1'
  const origin = process.env.AURA_WEB_ORIGIN
  const headers = { origin, 'content-type': 'application/json', 'X-Aura-Session': 'tab-if-blocked' }
  const authorize = (path, token, source = origin, method = 'GET') => fetch(url + path, {
    method, headers: { origin: source, authorization: 'Bearer ' + token },
  })
  try {
    const preflight = await fetch(url + '/admin/login', { method: 'OPTIONS', headers: { origin } })
    assert.match(preflight.headers.get('access-control-allow-headers'), /Authorization, X-Aura-Session/i)
    const account = { ...admin, email: 'tab-test@example.org' }
    const code = await require('../stubs/api/admin-accounts').invite(account.email)
    const registered = await fetch(url + '/admin/register', { method: 'POST', headers, body: JSON.stringify({ ...account, code }) })
    assert.equal(registered.status, 201)
    const first = registered.headers.get('x-aura-session')
    assert.ok(first && first.length === 64)
    assert.equal(registered.headers.get('access-control-expose-headers'), 'X-Aura-Session')
    assert.equal(registered.headers.get('set-cookie'), null)
    assert.deepEqual(await registered.json(), { signedIn: true })
    assert.equal((await authorize('/admin/reviews', first)).status, 200)
    assert.equal((await authorize('/admin/reviews', first, 'https://other.example')).status, 403)
    assert.equal((await authorize('/admin/reviews', first, '')).status, 401)
    assert.equal(await (await authorize('/accounts/session', first)).json(), null)
    assert.equal((await authorize('/admin/logout', first, origin, 'POST')).status, 200)
    assert.equal((await authorize('/admin/reviews', first)).status, 401)
    const signedIn = await fetch(url + '/admin/login', { method: 'POST', headers, body: JSON.stringify(account) })
    const second = signedIn.headers.get('x-aura-session')
    assert.ok(second && second !== first)
    assert.deepEqual(await (await authorize('/admin/session', second)).json(), { signedIn: true })
    const saved = await fetch(url + '/accounts/register', { method: 'POST', headers, body: JSON.stringify({ ...guest, email: 'tab-guest@example.org' }) })
    const visitor = saved.headers.get('x-aura-session')
    assert.ok(!!visitor)
    assert.equal((await authorize('/admin/support', visitor)).status, 401)
    assert.equal((await (await authorize('/accounts/session', visitor)).json()).email, 'tab-guest@example.org')
  } finally { delete process.env.AURA_CROSS_SITE }
})

test('browsers returning the probe keep HttpOnly authentication without exposing a token', async () => {
  process.env.AURA_CROSS_SITE = '1'
  const origin = process.env.AURA_WEB_ORIGIN
  try {
    const probe = await fetch(url + '/admin/session', { headers: { origin } })
    const cookie = probe.headers.getSetCookie()[0].split(';')[0]
    assert.equal(cookie, 'auraAdminSessionProbe=1')
    const result = await fetch(url + '/admin/login', { method: 'POST',
      headers: { origin, cookie, 'content-type': 'application/json', 'X-Aura-Session': 'tab-if-blocked' },
      body: JSON.stringify(admin) })
    assert.equal(result.status, 200)
    assert.equal(result.headers.has('x-aura-session'), false)
    assert.ok(result.headers.get('set-cookie').includes('HttpOnly'))
  } finally { delete process.env.AURA_CROSS_SITE }
})

test('international catalogue supports a server-priced booking and cancellation', async () => {
  const client = device()
  const user = await client('/accounts/register', 201, { ...guest, email: randomUUID() + '@example.org' })
  const checkOut = new Date(Date.parse(user.today) + 86400000).toISOString().slice(0, 10)
  const stay = { id: randomUUID(), hotelId: 'capella-sydney', roomId: 'standard', checkIn: user.today,
    checkOut, guests: 2, total: 54900, points: 0 }
  await client('/accounts/bookings', 409, { ...stay, total: 100 })
  const created = await client('/accounts/bookings', 201, stay)
  assert.equal(created.hotelName, 'Capella Sydney')
  await client('/accounts/bookings/' + created.id + '/cancel', 200, {})
})
