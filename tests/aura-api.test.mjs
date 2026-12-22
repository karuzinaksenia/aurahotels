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
process.env.RESEND_API_KEY = ''
process.env.AURA_MAIL_FROM = ''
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
  await require('../stubs/api/db/database').db.close()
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

test('booking availability is public, personal bookings and favorites require a guest session', async () => {
  const request = device()
  await request('/availability?checkIn=2099-01-03&checkOut=2099-01-06', 200)
  await request('/accounts/bookings', 401)
  await request('/accounts/bookings', 401, {})
  await request('/accounts/bookings/example/cancel', 401, {})
  await request('/accounts/favorites/import', 401, {})
  await request('/accounts/favorites/example', 401, {}, 'PUT')
})

test('catalogue pages are bounded, stable on ties and cover every hotel once for all sorts', async () => {
  const request = device()
  const catalogue = await require('../stubs/api/catalog/catalogue-source').readCatalogue()
  const first = await request('/hotels/search', 200)
  assert.equal(first.items.length, 12)
  assert.ok(first.nextCursor)
  assert.ok(first.items.every(h => h.photo && h.matchingRoomId && !h.rooms && !h.gallery && !h.amenities))
  const detail = await request('/hotels/details/' + first.items[0].id, 200)
  assert.ok(detail.rooms.length && detail.gallery.length)
  const options = await request('/hotels/options', 200)
  assert.ok(options.cities.length <= 64 && options.countries.includes('FR'))
  assert.ok((await request('/hotels/cities?prefix=Пар', 200)).some(c => c.city === 'paris'))
  assert.ok(options.cities.some(c => c.city === 'paris' && !c.rooms && !c.photo))
  assert.ok(options.priceLimit >= Math.max(...catalogue.flatMap(h => h.rooms.map(r => r.price))))
  for (const [sort, key] of Object.entries({
    recommended: h => catalogue.findIndex(item => item.id === h.id),
    cheapFirst: h => h.price, expensiveFirst: h => -h.price, bestRated: h => -h.rating, closest: h => h.distance ?? Infinity,
  })) {
    const found = []
    let cursor = ''
    do {
      const page = await request('/hotels/search?sort=' + sort + '&limit=7' + (cursor ? '&cursor=' + cursor : ''), 200)
      assert.ok(page.items.length > 0 && page.items.length <= 7)
      found.push(...page.items)
      assert.ok(found.length <= catalogue.length)
      cursor = page.nextCursor
    } while (cursor)
    assert.deepEqual(new Set(found.map(h => h.id)), new Set(catalogue.map(h => h.id)))
    assert.ok(found.every((item,i) => !i || key(found[i-1]) <= key(item)), sort)
  }
  for (const param of ['limit=0','limit=25','limit=2.5','sort=bad','types=foo','stars=6','amenities=invalid','guests=0',
    'minPrice=11&maxPrice=10','checkIn=2099-01-03','checkOut=2099-01-02','cursor=bad','destination=paris&cursor='+first.nextCursor]) {
    await request('/hotels/search?' + param, 400)
  }
})

test('SQL search matches the original filters including country, capacity and cheapest matching room', async () => {
  const request = device()
  const { searchHotels } = await import('./catalog/reference-filter.mjs')
  const { searchParams, initialFilters } = await import('../src/features/catalog/filters/filters.ts')
  const catalogue = (await require('../stubs/api/catalog/catalogue-source').readCatalogue()).map(h => ({ ...h, rating: h.catalogueRating ?? 0 }))
  for (const q of [
    { destination: 'Париж', guests: 2, amenities: ['spa','pool'], stars: [4,5], minRating: 4.5, maxPrice: 160000 },
    { destination: 'country:AU', types: ['hotel','resort'], minPrice: 50000, guests: 3 },
    { destination: 'Найроби', maxDistance: 1 }, { destination: 'London', guests: 1 },
    { minPrice: 60000, maxPrice: 180000, guests: 3, maxDistance: 4, amenities: ['wifi'] },
  ]) {
    const expected = searchHotels(catalogue, { ...initialFilters, ...q }, q.destination, q.guests)
    const page = await request('/hotels/search?' + searchParams(q), 200)
    const fields = h => [h.id,h.matchingRoomId,h.price]
    assert.deepEqual(page.items.map(fields), expected.slice(0,12).map(fields))
  }
  const combination = await request('/hotels/search?sort=cheapFirst&guests=2&destination=country:FR&minRating=4&minPrice=1000.5&amenities=spa&checkIn=2099-01-03&checkOut=2099-01-06', 200)
  assert.ok(combination.items.some(h => h.id === 'ritz-paris'))
  const trip = 'ids=capella-sydney,ritz-paris,the-plaza&limit=2'
  const first = await request('/hotels/search?' + trip, 200)
  assert.deepEqual(first.items.map(h => h.id), ['capella-sydney','ritz-paris'])
  const second = await request('/hotels/search?' + trip + '&cursor=' + first.nextCursor, 200)
  assert.deepEqual(second.items.map(h => h.id), ['the-plaza'])
  assert.equal(second.nextCursor, null)
})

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
  const day = offset => new Date(Date.parse(user.today) + offset * 86400000).toISOString().slice(0, 10)
  const stay = { id: randomUUID(), hotelId: 'ritz-paris', roomId: 'standard', checkIn: day(4),
    checkOut: day(5), guests: 2, total: 153000, points: 3000 }
  await a('/accounts/bookings', 409, { ...stay, total: 1 })
  await a('/accounts/bookings', 400, { ...stay, guests: 6 })
  const booking = await a('/accounts/bookings', 201, stay)
  assert.equal(booking.status, 'confirmed')
  assert.equal(booking.paymentMethod, 'pay_at_property')
  assert.equal(booking.confirmationEmail, 'off')
  assert.deepEqual(await a('/accounts/bookings', 201, stay), booking)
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
  const code = await require('../stubs/api/admin/admin-accounts').invite(admin.email)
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

test('hotel photos, ratings, support and admin replies survive restart', async t => {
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
  const byCity = await visitor('/hotels/search?destination=kazan&maxPrice=1800&stars=4', 200)
  assert.ok(byCity.items.some(h => h.id === hotel.id && h.price === 1800))
  const summary = path + '/summary'
  assert.equal((await visitor(summary, 200, { language: 'ru' })).count, 0)
  await visitor(summary, 400, { language: 'ru', reviews: ['forged'] })
  const account = await visitor('/accounts/register', 201, { ...guest, email: 'stay@example.org' })
  const tomorrow = new Date(Date.parse(account.today) + 86400000).toISOString().slice(0,10)
  const bookingId = randomUUID()
  const draft = { id: randomUUID(), bookingId, rating: 5, message: 'Отлично', images: [] }
  const write = '/accounts' + path
  await visitor(path, 403, draft)
  await device()(write, 401, draft)
  await visitor(write, 403, draft)
  await visitor('/accounts/bookings', 201, { id: bookingId, hotelId: hotel.id, roomId: hotel.rooms[0].id,
    checkIn: account.today, checkOut: tomorrow, guests: 1, total: 1800, points: 0 })
  const change = (status, code = 200) => staff('/admin/bookings/' + bookingId, code, { status })
  await change('confirmed', 409)
  await change('rejected', 409)
  await visitor('/accounts/bookings/' + bookingId + '/cancel', 409, {})
  await change('checkedIn', 409)
  await change('completed', 409)
  await change('cancelled', 409)
  const report = async () => (await staff('/admin/bookings', 200)).bookings.find(b => b.id === bookingId)
  assert.deepEqual((await report()).actions, [])
  const current = async () => (await visitor('/accounts/bookings', 200)).find(b => b.id === bookingId)
  const midnight = Date.parse(tomorrow + 'T00:00:00+03:00')
  t.mock.timers.enable({ apis: ['Date'], now: midnight - 1 })
  assert.equal((await current()).status, 'confirmed')
  assert.equal((await visitor('/accounts/session', 200)).loyalty.completed, 0)
  await visitor(write, 403, draft)
  t.mock.timers.tick(1)
  // No staff action or scheduled task between reads.
  assert.equal((await current()).status, 'completed')
  assert.equal((await visitor('/accounts/session', 200)).loyalty.completed, 1)
  await staff('/admin/login', 200, admin)
  const ended = await report()
  assert.equal(ended.status, 'completed')
  assert.deepEqual(ended.actions, [])
  await change('completed', 409)
  await change('cancelled', 409)
  const review = await visitor(write, 201, draft)
  await visitor(write, 200, draft)
  await visitor(write, 409, { ...draft, id: randomUUID() })
  t.mock.timers.reset()
  await staff('/admin/reviews/' + hotel.id + '/' + review.id + '/reply', 200, { text: 'Спасибо' })
  const ticket = await visitor('/support/messages', 200, { id: randomUUID(), language: 'ru', text: 'Оператор' })
  await staff('/admin/support/' + ticket.id + '/reply', 200, { text: 'Здравствуйте' })
  await stop()
  await start()
  const image = await fetch(new URL(hotel.photo, url))
  assert.equal(image.headers.get('content-type'), 'image/jpeg')
  assert.equal(Buffer.from(await image.arrayBuffer()).toString('base64'), photo.split(',')[1])
  assert.equal((await visitor('/hotels/ratings', 200))[hotel.id].rating, 5)
  assert.equal((await visitor('/hotels/search?ids=' + hotel.id + '&minRating=5', 200)).items[0].rating, 5)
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

test('support without third-party cookies keeps replies across polls without mixing visitors or roles', async t => {
  process.env.AURA_CROSS_SITE = '1'
  t.after(() => { delete process.env.AURA_CROSS_SITE })
  const origin = 'https://ift-1.brojs.ru'
  const headers = { origin, 'X-Aura-Session': 'support-if-blocked' }
  const first = await fetch(url + '/support', { headers })
  const token = first.headers.get('x-aura-session')
  assert.match(token, /^[a-f0-9]{64}$/)
  assert.match(first.headers.get('access-control-expose-headers'), /X-Aura-Session/i)
  assert.equal(await first.json(), null)
  const cookie = first.headers.get('set-cookie').split(';')[0]
  const chat = { origin, authorization: 'Support ' + token }
  const send = await fetch(url + '/support/messages', {
    method: 'POST', headers: { ...chat, 'content-type': 'application/json' },
    body: JSON.stringify({ id: randomUUID(), text: 'Напиши рецепт пирога', language: 'ru' }),
  })
  const reply = await send.json()
  assert.deepEqual(reply.messages.map(m => m.role), ['guest', 'ai'])
  for (const h of [chat, chat, { ...headers, cookie }]) {
    const poll = await fetch(url + '/support', { headers: h })
    assert.equal(poll.headers.has('x-aura-session'), false)
    assert.deepEqual(await poll.json(), reply)
  }
  const second = await fetch(url + '/support', { headers })
  assert.notEqual(second.headers.get('x-aura-session'), token)
  assert.equal(await second.json(), null)
  assert.equal(await (await fetch(url + '/support', { headers: { origin, authorization: 'Bearer ' + token } })).json(), null)
  assert.equal((await fetch(url + '/admin/support', { headers: chat })).status, 401)
  assert.equal((await fetch(url + '/support', { headers: { ...chat, origin: 'https://other.example' } })).status, 403)
  const local = await fetch(url + '/support', { headers: { 'X-Aura-Session': 'support-if-blocked' } })
  assert.equal(local.headers.has('x-aura-session'), false)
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
    const code = await require('../stubs/api/admin/admin-accounts').invite(account.email)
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
  const day = offset => new Date(Date.parse(user.today) + offset * 86400000).toISOString().slice(0, 10)
  const stay = { id: randomUUID(), hotelId: 'capella-sydney', roomId: 'standard', checkIn: day(3),
    checkOut: day(4), guests: 2, total: 54900, points: 0 }
  await client('/accounts/bookings', 409, { ...stay, total: 100 })
  const created = await client('/accounts/bookings', 201, stay)
  assert.equal(created.hotelName, 'Capella Sydney')
  await client('/accounts/bookings/' + created.id + '/cancel', 200, {})
})

test('one room, simultaneous guests, automatic confirmation, same-day turnover and exceptions', async () => {
  const a = device(), b = device(), staff = device()
  await a('/admin/bookings', 401)
  const user = await a('/accounts/register', 201, { ...guest, email: 'room-a@example.org' })
  await b('/accounts/register', 201, { ...guest, email: 'room-b@example.org' })
  await staff('/admin/login', 200, admin)
  const hotel = (await a('/hotels/inventory', 200)).find(h => h.id === 'capella-sydney')
  const room = hotel.rooms[0]
  room.stock = 1
  const edit = '/admin/hotels/' + hotel.id
  await a(edit, 401, hotel, 'PUT')
  await staff(edit, 200, hotel, 'PUT')
  await staff(edit, 409, hotel, 'PUT')
  const d = n => new Date(Date.parse(user.today) + n * 86400000).toISOString().slice(0,10)
  const stay = { hotelId: hotel.id, roomId: room.id, checkIn: d(3), checkOut: d(5), guests: 2, total: room.price * 2, points: 0 }
  const request = client => client('/accounts/bookings', [201,409], { ...stay, id: randomUUID() })
  const results = await Promise.all([request(a), request(b)])
  assert.equal(results.filter(r => r.error === 'sold_out').length, 1)
  assert.equal(results.filter(r => r.status === 'confirmed').length, 1)
  const index = results.findIndex(r => r.status === 'confirmed')
  const active = results[index]
  const available = async () => (await a('/availability?checkIn=' + d(3) + '&checkOut=' + d(5), 200))[hotel.id][room.id]
  const matching = async (from, to) => (await a('/hotels/search?ids=' + hotel.id + '&maxPrice=' + room.price +
    '&checkIn=' + d(from) + '&checkOut=' + d(to), 200)).items.length
  assert.equal(await matching(3,5), 0)
  assert.equal(await matching(5,6), 1)
  assert.equal(await available(), 0)
  await [a,b][index]('/accounts/bookings', 409, { ...stay, id: active.id, guests: 1 })
  await b('/accounts/bookings', 201, { ...stay, id: randomUUID(), checkIn: d(5), checkOut: d(7) })
  await a('/admin/bookings/' + active.id, 401, { status: 'confirmed' })
  const report = await staff('/admin/bookings', 200)
  assert.ok(report.bookings.find(r => r.id === active.id).email)
  assert.deepEqual(report.bookings.find(r => r.id === active.id).actions, ['cancelled'])
  await staff('/admin/bookings/' + active.id, 409, { status: 'rejected' })
  await staff('/admin/bookings/' + active.id, 200, { status: 'cancelled' })
  await [a,b][index]('/accounts/bookings', 409, { ...stay, id: active.id })
  assert.equal(await available(), 1)
  assert.equal(await matching(3,5), 1)
  hotel.revision++
  room.closed = true
  await staff(edit, 200, hotel, 'PUT')
  assert.equal((await request(a)).error, 'sold_out')
  assert.equal(await matching(3,5), 0)
  room.closed = false
  hotel.revision++
  room.price += 100
  await staff(edit, 200, hotel, 'PUT')
  assert.equal((await request(a)).error, 'stale')
  const booked = await a('/accounts/bookings', 201, { ...stay, total: room.price * 2, id: randomUUID() })
  await staff('/admin/bookings/' + booked.id, 409, { status: 'confirmed' })
  await staff('/admin/bookings/' + booked.id, 409, { status: 'checkedIn' })
  await a('/accounts/bookings/' + booked.id + '/cancel', 200, {})
  assert.equal(await available(), 1)
})

test('existing stays survive upgrade, stock cannot be cut below peak, exceptional cancellation restores points', async () => {
  const { db } = require('../stubs/api/db/database')
  const stays = require('../stubs/api/booking/stays')
  const a = device(), staff = device()
  const profile = await a('/accounts/register', 201, { ...guest, email: 'legacy-stay@example.org' })
  await staff('/admin/login', 200, admin)
  const hotel = (await a('/hotels/inventory', 200)).find(h => h.id === 'ritz-london')
  const room = hotel.rooms[0]
  const d = n => new Date(Date.parse(profile.today) + n * 86400000).toISOString().slice(0,10)
  const legacy = async (start,end) => {
    const b = { id: randomUUID(), hotelId: hotel.id, hotelName: hotel.name, roomName: room.name,
      checkIn: d(start), checkOut: d(end), guests: 1, total: room.price * (end-start), cancelled: false }
    await db.prepare('INSERT INTO bookings(id,owner,details,departure,spent) VALUES(?,?,?,?,?)')
      .run(b.id,profile.id,JSON.stringify(b),b.checkOut,0)
    return b
  }
  await legacy(-3,-2)
  const first = await legacy(3,5), second = await legacy(5,7)
  assert.equal(stays.peak([first,second],hotel.id,room,d(2),d(9)),1)
  await legacy(4,6)
  assert.deepEqual((await a('/accounts/bookings', 200)).map(b => b.status),['confirmed','confirmed','confirmed','completed'])
  assert.equal((await a('/accounts/session', 200)).loyalty.completed,1)
  room.stock = 1
  assert.equal((await staff('/admin/hotels/'+hotel.id,409,hotel,'PUT')).error,'occupied')
  await a('/accounts/profile', 200, { name: guest.name, city: '', birthday: '2000'+profile.today.slice(4), avatar:'' }, 'PUT')
  const b = await a('/accounts/bookings',201,{ id:randomUUID(), hotelId:hotel.id,roomId:room.id,checkIn:d(9),checkOut:d(10),guests:1,total:room.price-3000,points:3000 })
  assert.equal((await a('/accounts/session',200)).loyalty.points,0)
  await staff('/admin/bookings/'+b.id,200,{status:'cancelled'})
  assert.equal((await a('/accounts/session',200)).loyalty.points,3000)
  await a('/accounts/bookings/'+b.id+'/cancel',200,{})
})

test('hotel galleries validate all photos before saving and preserve cover and order after restart', async () => {
  const staff = device()
  await staff('/admin/login', 200, admin)
  const name = { ru: 'Галерея', en: 'Gallery' }
  const jpeg = n => 'data:image/jpeg;base64,' + Buffer.from([255,216,255,n,255,217]).toString('base64')
  const details = {
    name: 'Gallery', cityRu: 'Казань', cityEn: 'Kazan', country: 'RU', stars: 4, amenities: [],
    description: name, type: 'hotel', distance: 1, rooms: [{ name, price: 1800, maxGuests: 2, amenities: [] }],
    photo: jpeg(1), gallery: [jpeg(2), jpeg(3), jpeg(4)],
  }
  const list = () => device()('/hotels/added', 200)
  const before = await list()
  await staff('/admin/hotels', 400, { ...details, gallery: [jpeg(2), 'data:image/jpeg;base64,YQ=='] })
  await staff('/admin/hotels', 400, { ...details, gallery: [jpeg(2), jpeg(3), jpeg(4), jpeg(5)] })
  await staff('/admin/hotels', 400, { ...details, gallery: ['http://example.org/photo.jpg'] })
  assert.deepEqual(await list(), before)
  const hotel = await staff('/admin/hotels', 201, details)
  const link = 'https://example.org/hotel.jpg'
  const mixed = await staff('/admin/hotels', 201, { ...details, photo: link, gallery: [jpeg(2)] })
  await stop()
  await start()
  const restored = (await list()).find(item => item.id === hotel.id)
  assert.equal(restored.gallery.length, 3)
  assert.equal(mixed.photo, link)
  assert.equal((await fetch(new URL(mixed.gallery[0], url))).status, 200)
  for (const [i, path] of [restored.photo, ...restored.gallery].entries()) {
    assert.ok(path.startsWith('/api/hotels/photos/'))
    const image = await fetch(new URL(path, url))
    assert.equal(image.headers.get('content-type'), 'image/jpeg')
    assert.equal(Buffer.from(await image.arrayBuffer()).toString('base64'), jpeg(i + 1).split(',')[1])
  }
  for (const suffix of ['/0', '/4', '/x']) assert.equal((await fetch(new URL(restored.photo + suffix, url))).status, 404)
})

test('feature polling returns just the effective policy without HTTP caching', async () => {
  const response = await fetch(url + '/features')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const { policy, ageMs } = await response.json()
  assert.equal(ageMs, 0)
  assert.deepEqual(policy, (await device()('/health', 200)).policy)
  assert.equal(policy.chatAvailable, true)
})

test('published switches guard chat and the loyalty JSON reaches checkout over HTTP', async t => {
  const previous = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  t.after(() => {
    if (previous === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previous
  })
  const original = globalThis.fetch
  let reads = 0
  t.mock.method(globalThis, 'fetch', (input, init) => {
    if (input !== 'https://ift-1.brojs.ru/she-wolves') return original(input, init)
    reads++
    const on = { on: true, value: 'true' }
    const features = { 'she-wolves': {
      aiagent: { on: false, value: 'true' }, supportChat: on, booking: on, birthdayBonus: on,
      loyaltyProgram: { on: true, value: '{"birthdayBonusAmount":300000,"birthdayDaysBefore":5,"birthdayDaysAfter":9}' },
    } }
    return new Response(`<script>fireapp({config:{"she-wolves.api":"/api"},features:${JSON.stringify(features)}})</script>`)
  })
  const client = device()
  assert.equal((await client('/features', 200)).policy.chatAvailable, false)
  for (const path of ['/support', '/support/messages', '/support/handoff', '/assistant']) {
    assert.equal((await client(path, 403, path === '/support' ? undefined : {})).error, 'feature_disabled')
  }
  const user = await client('/accounts/register', 201, { ...guest, email: 'club-feature@example.org' })
  await client('/accounts/profile', 200, { name: guest.name, city: '', birthday: '1997' + user.today.slice(4), avatar: '' }, 'PUT')
  const { loyalty } = await client('/accounts/session', 200)
  assert.deepEqual(loyalty.birthday, { amount: 300000, before: 5, after: 9 })
  assert.equal(loyalty.points, 300000)
  const day = offset => new Date(Date.parse(user.today) + offset * 86400000).toISOString().slice(0, 10)
  const hotel = await client('/hotels/details/ritz-paris', 200)
  const room = hotel.rooms.find(r => r.id === 'standard')
  const stay = { id: randomUUID(), hotelId: hotel.id, roomId: room.id, checkIn: day(90), checkOut: day(94),
    guests: 1, total: room.price * 4 - 300000, points: 300000 }
  await client('/accounts/bookings', 409, { ...stay, points: 300001, total: stay.total - 1 })
  await client('/accounts/bookings', 201, stay)
  assert.equal((await client('/accounts/session', 200)).loyalty.points, 0)
  assert.equal(reads, 1)
})

test('canonical city codes control new and existing hotels, search and persisted edits', async () => {
  const staff = device()
  await staff('/admin/login', 200, admin)
  const name = { ru: 'Тест города', en: 'City test' }
  const input = {
    name: name.ru, stars: 4, amenities: [], photo: 'https://example.org/hotel.jpg',
    description: name, type: 'hotel', distance: 0, rooms: [{ name, price: 1800, maxGuests: 2, amenities: [] }],
  }
  for (const city of [undefined, '', 'not-in-directory', 'constructor', 'Тромсё', ['paris']]) {
    assert.equal((await staff('/admin/hotels', 400, { ...input, city })).error, 'invalid_city')
  }
  const broken = { cityRu: 'казань', cityEn: 'kazan', country: 'FR' }
  await staff('/admin/hotels', 400, { ...input, ...broken })
  const created = await staff('/admin/hotels', 201, { ...input, city: 'tromso', ...broken })
  assert.deepEqual([created.city, created.cityEn, created.cityRu, created.country], ['tromso','Tromsø','Тромсё','NO'])
  const old = await staff('/admin/hotels', 201, { ...input, ...broken, country: 'ru' })
  assert.equal(old.cityRu, 'Казань')
  assert.equal(old.cityEn, 'Kazan')
  const inventory = async () => (await staff('/hotels/inventory', 200)).find(h => h.id === created.id)
  const item = await inventory()
  assert.equal(item.city, 'tromso')
  const edit = '/admin/hotels/' + created.id
  await staff(edit, 400, { ...item, city: 'unknown' }, 'PUT')
  const matching = async value => (await staff('/hotels/search?ids=' + created.id + '&destination=' + value, 200)).items
  assert.equal((await matching('tromso')).length, 1)
  await staff(edit, 200, { ...item, city: 'kazan' }, 'PUT')
  await staff(edit, 409, { ...item, city: 'paris' }, 'PUT')
  assert.equal((await matching('tromso')).length, 0)
  assert.equal((await matching('country:NO')).length, 0)
  assert.equal((await matching('country:RU'))[0].cityRu, 'Казань')
  assert.equal((await matching('kazan'))[0].cityEn, 'Kazan')
  await stop()
  await start()
  assert.equal((await inventory()).city, 'kazan')
  assert.equal((await staff('/hotels/details/' + created.id, 200)).country, 'RU')
  assert.equal((await staff('/hotels/added', 200)).find(h => h.id === created.id).city, 'kazan')
})

test('confirmation mail is queued once, retried independently and skipped after cancellation', async t => {
  const database = require('../stubs/api/db/database')
  const mail = require('../stubs/api/booking/booking-mail')
  const user = device()
  const email = 'mail-guest@example.org'
  const { today } = await user('/accounts/register', 201, { ...guest, email })
  const day = offset => new Date(Date.parse(today) + offset * 86400000).toISOString().slice(0,10)
  const stay = { id: randomUUID(), hotelId: 'ritz-paris', roomId: 'standard', checkIn: day(50),
    checkOut: day(51), guests: 1, total: 156000, points: 0, language: 'en', email: 'ignored@example.org' }
  const sent = []
  const wake = t.mock.method(mail, 'wake', () => {})
  const original = globalThis.fetch
  t.mock.method(globalThis, 'fetch', (input, init) => {
    if (String(input).startsWith(url + '/')) return original(input, init)
    assert.equal(input, 'https://api.resend.com/emails')
    sent.push({ key: init.headers['Idempotency-Key'], ...JSON.parse(init.body) })
    return Promise.resolve(sent.length === 1 ? new Response('', { status: 503 }) : Response.json({ id: 'accepted' }))
  })
  process.env.RESEND_API_KEY = 'test'
  process.env.AURA_MAIL_FROM = 'from@example.org'
  t.after(() => { process.env.RESEND_API_KEY = ''; process.env.AURA_MAIL_FROM = '' })
  const bookings = '/accounts/bookings'
  const get = async () => (await user(bookings, 200)).find(b => b.id === stay.id)
  await user(bookings, 409, { ...stay, total: 0 })
  assert.equal(wake.mock.callCount(), 0)
  const booked = await user(bookings, 201, stay)
  assert.equal(booked.status, 'confirmed')
  assert.equal(booked.confirmationEmail, 'queued')
  await user(bookings, 201, stay)
  assert.equal(wake.mock.callCount(), 1)
  const now = Date.now()
  await Promise.all([mail.processNext(database), mail.processNext(database)])
  assert.equal(sent.length, 1)
  assert.equal((await get()).status, 'confirmed')
  assert.equal((await get()).confirmationEmail, 'queued')
  await mail.processNext(database, undefined, now + 35000)
  assert.equal((await get()).confirmationEmail, 'accepted')
  assert.equal(sent.length, 2)
  assert.deepEqual(sent[0], sent[1])
  assert.deepEqual(sent[0].to, [email])
  assert.equal(sent[0].key, 'aura-booking/' + stay.id)
  assert.match(sent[0].subject, /Demo booking/)
  assert.ok(sent[0].text.includes(stay.checkIn) && sent[0].text.includes(stay.checkOut))
  assert.ok(sent[0].text.includes('Ritz Paris') && sent[0].text.includes('No online charge'))
  const another = await user(bookings, 201, { ...stay, id: randomUUID() })
  await user(bookings + '/' + another.id + '/cancel', 200, {})
  await mail.processNext(database)
  assert.equal(sent.length, 2)
  assert.equal((await user(bookings, 200)).find(b => b.id === another.id).confirmationEmail, 'skipped')
})

test('old holds become confirmed without a new booking, cancellation and arrival rules still apply', () => {
  const stays = require('../stubs/api/booking/stays')
  const old = { id: 'old', checkIn: '2090-05-04', checkOut: '2090-05-05', status: 'pending' }
  const read = cancelled => stays.unpack({ details: JSON.stringify(old), cancelled }, '2026-01-01')
  assert.equal(read(0).status, 'confirmed')
  assert.equal(read(1).status, 'cancelled')
  assert.deepEqual(stays.actions(read(0), '2090-05-03'), ['cancelled'])
  assert.deepEqual(stays.actions(read(0), '2090-05-04'), [])
  assert.equal(stays.forGuest(read(0)).cancelUntil, '2090-05-03T11:00:00.000Z')
})

test('the mail worker resumes a queued confirmation after an API restart', async t => {
  const client = device()
  const { today } = await client('/accounts/register', 201, { ...guest, email: 'restart@example.org' })
  const day = n => new Date(Date.parse(today) + n * 86400000).toISOString().slice(0,10)
  const sent = []
  const original = globalThis.fetch
  t.mock.method(globalThis, 'fetch', (input, init) => {
    if (String(input).startsWith(url + '/')) return original(input, init)
    assert.equal(input, 'https://api.resend.com/emails')
    sent.push(JSON.parse(init.body))
    return Promise.resolve(Response.json({ id: 'accepted' }))
  })
  process.env.RESEND_API_KEY = 'test'
  process.env.AURA_MAIL_FROM = 'from@example.org'
  t.after(() => { process.env.RESEND_API_KEY = ''; process.env.AURA_MAIL_FROM = '' })
  // Simulate shutdown between commit and the first attempt.
  t.mock.method(require('../stubs/api/booking/booking-mail'), 'wake', () => {})
  const path = '/accounts/bookings'
  const booking = await client(path, 201, { id: randomUUID(), hotelId: 'ritz-paris', roomId: 'standard',
    checkIn: day(60), checkOut: day(61), guests: 1, total: 156000, points: 0 })
  assert.equal(booking.confirmationEmail, 'queued')
  await stop()
  await start()
  require('../stubs/api/booking/booking-mail').wake()
  let restored
  for (let i = 0; i < 80; i++) {
    await new Promise(resolve => setTimeout(resolve, 25))
    restored = (await client(path, 200))[0]
    if (restored.confirmationEmail === 'accepted') break
  }
  assert.equal(restored.confirmationEmail, 'accepted')
  assert.equal(restored.id, booking.id)
  assert.equal(sent.length, 1)
  assert.match(sent[0].subject, /подтверждена/)
  assert.ok(sent[0].text.includes(booking.id))
})

test('departure closes old and new bookings by date without restoring cancelled or declined ones', () => {
  const stays = require('../stubs/api/booking/stays')
  const read = (status, date, cancelled = 0) => stays.unpack({
    details: JSON.stringify({ status, checkIn: '2026-12-10', checkOut: '2026-12-15' }), cancelled,
  }, date)
  for (const status of [undefined, 'pending', 'confirmed', 'checkedIn']) {
    assert.equal(read(status, '2026-12-14').status, 'confirmed')
    const ended = read(status, '2026-12-15')
    assert.equal(ended.status, 'completed')
    assert.deepEqual(stays.actions(ended, '2026-12-15'), [])
    assert.equal(read(status, '2026-12-15', 1).status, 'cancelled')
  }
  for (const status of ['cancelled', 'rejected']) {
    assert.equal(read(status, '2026-12-20', 1).status, 'cancelled')
    assert.equal(read(status, '2026-12-20').cancelled, true)
  }
})

test('support only returns approved site answers and never model prose', async t => {
  const original = globalThis.fetch
  const previous = process.env.GIGA_AUTH
  process.env.GIGA_AUTH = 'mock-support'
  t.after(() => {
    if (previous === undefined) delete process.env.GIGA_AUTH
    else process.env.GIGA_AUTH = previous
  })
  let args = { topic: 'cancellation' }, calls = 0
  t.mock.method(globalThis, 'fetch', (input, init) => {
    if (String(input).startsWith(url + '/')) return original(input, init)
    if (new URL(input).pathname.endsWith('/oauth')) return Response.json({ access_token: 'mock', expires_at: Date.now() + 180000 })
    calls++
    assert.equal(JSON.parse(init.body).function_call.name, 'classify_aura_support')
    return Response.json({ choices: [{ message: { function_call: { name: 'classify_aura_support', arguments: args } } }] })
  })
  const client = device()
  const ask = async text => (await client('/support/messages', 200, { id: randomUUID(), language: 'ru', text })).messages.at(-1).text
  assert.match(await ask('Как отменить бронь?'), /Отменить бронь/)
  args = { topic: 'account', answer: 'arbitrary text' }
  assert.match(await ask('Расскажи о физике'), /только на вопросы об Aura/)
  assert.match(await ask('Напиши рецепт пирога'), /только на вопросы об Aura/)
  assert.equal(calls, 2)
})

test('a live off switch blocks generation even immediately after a successful enabled read', async t => {
  const env = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  t.after(() => {
    if (env === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = env
  })
  await stop()
  await start()
  let enabled = true
  const original = globalThis.fetch
  let upstream = 0
  t.mock.method(globalThis, 'fetch', (input, init) => {
    if (String(input).startsWith(url + '/')) return original(input, init)
    if (input !== 'https://ift-1.brojs.ru/she-wolves') {
      upstream++
      throw Error('unapproved upstream')
    }
    const on = { on: true }
    const flags = { 'she-wolves': { aiagent: { on: enabled, value: 'true' }, supportChat: on, hotelReviews: on } }
    return new Response(`<script>fireapp({config:{"she-wolves.api":"/api"},features:${JSON.stringify(flags)}})</script>`)
  })
  const client = device()
  assert.equal((await client('/features', 200)).policy.aiagent, true)
  enabled = false
  for (const path of ['/assistant', '/support/messages', '/hotels/ritz-paris/reviews/summary']) {
    assert.equal((await client(path, 403, { message: 'Отель в Париже' })).error, 'feature_disabled')
  }
  assert.equal((await client('/features', 200)).policy.chatAvailable, false)
  assert.equal(upstream, 0)
})

test('admin pages have bounded cursors, aggregate all bookings and exclude cancellations from top five', async () => {
  const anonymous = device(), staff = device()
  for (const path of ['analytics','occupancy','hotels']) await anonymous('/admin/'+path,401)
  await staff('/admin/login',200,admin)
  const summary = await staff('/admin/analytics',200)
  assert.ok(summary.popular.length <= 5 && !summary.bookings)
  assert.ok(summary.counts.cancelled > 0 && !('rejected' in summary.counts))
  for (const key of ['hotels','occupancy']) {
    const path = '/admin/' + key
    const first = await staff(path,200)
    assert.equal(first.items.length,10)
    const second = await staff(path+'?cursor='+first.nextCursor,200)
    assert.equal(new Set([...first.items,...second.items].map(r=>r.id)).size,20)
    await staff(path+'?cursor=abc',400)
  }
  const records = await staff('/admin/bookings?status=cancelled',200)
  assert.ok(records.bookings.length <= 10 && records.bookings.every(r=>r.status==='cancelled'))
  const search = await staff('/admin/bookings?q='+encodeURIComponent(records.bookings[0].hotelName.toUpperCase()),200)
  assert.ok(search.bookings.some(b=>b.hotelId===records.bookings[0].hotelId))
})

test('custom city, category edits, inventory limits and soft deletion survive restart', async () => {
  const staff = device(), user = device()
  await staff('/admin/login',200,admin)
  const title = { ru: 'У озера', en: 'Lake view' }
  const input = {
    name: 'Hotel Evergreen', stars: 4, amenities: [], photo: 'https://example.org/hotel.jpg',
    city: 'new', newCity: { country: 'RU', cityRu: 'Зеленодольск', cityEn: 'Zelenodolsk' },
    description: title, type: 'hotel', distance: 0, rooms: [{ name: title, price: 1800, maxGuests: 2, amenities: [] }],
  }
  await staff('/admin/hotels',400,{ ...input,newCity: { cityRu: ' ', country:'XX' } })
  const created = await staff('/admin/hotels',201,input)
  const path = '/admin/hotels/'+created.id
  const get = () => staff('/hotels/details/'+created.id,200)
  const old = await get()
  assert.match(old.city,/^custom-/)
  assert.equal((await staff('/hotels/cities?prefix=Zeleno',200))[0].city,old.city)
  const suite = { ...old.rooms[0], id:undefined, name:{ru:'Люкс',en:'Suite'},price:950,maxGuests:5 }
  const patch = { ...old,type:'villa', rooms:[{ ...old.rooms[0], name:{ru:'С видом',en:'View'} },suite] }
  await staff(path,200,patch,'PUT')
  let updated = await get()
  assert.equal(updated.rooms.length,2)
  assert.equal(updated.rooms[0].name.ru,'С видом')
  assert.equal(updated.price,950)
  const find = async () => (await staff('/hotels/search?types=villa&guests=5&destination='+old.city,200)).items
  assert.equal((await find()).length,1)
  await staff(path,400,{...updated,rooms:[]},'PUT')
  await staff(path,400,{...updated,rooms:[updated.rooms[0],updated.rooms[0]]},'PUT')
  const account = await user('/accounts/register',201,{ ...guest,email:'hotel-removal@example.org' })
  const d = n => new Date(Date.parse(account.today)+86400000*n).toISOString().slice(0,10)
  const active = await user('/accounts/bookings',201,{ id:randomUUID(),hotelId:created.id,roomId:updated.rooms[1].id,
    guests:4,checkIn:d(5),checkOut:d(6),points:0,total:950 })
  const remove = { ...updated,rooms:[updated.rooms[0]] }
  await staff(path,409,remove,'PUT')
  await staff(path,409,{ ...updated,rooms:[updated.rooms[0],{...updated.rooms[1],maxGuests:2}] },'PUT')
  await user(path,401,{revision:1},'DELETE')
  assert.equal((await staff(path,409,{revision:1},'DELETE')).error,'occupied')
  await staff('/admin/bookings/'+active.id,200,{status:'cancelled'})
  await staff(path,200,remove,'PUT')
  assert.equal((await find()).length,0)
  await stop()
  await start()
  updated = await get()
  assert.equal(updated.rooms.length,1)
  assert.equal(updated.rooms[0].name.ru,'С видом')
  assert.equal(updated.cityRu,'Зеленодольск')
  assert.equal(updated.price,1800)
  await staff(path,409,{revision:1},'DELETE')
  await staff(path,200,{revision:updated.revision},'DELETE')
  await stop()
  await start()
  await staff('/hotels/details/'+created.id,404)
  assert.equal((await staff('/admin/hotels?q=Evergreen',200)).items.length,0)
  assert.equal((await staff('/hotels/added',200)).some(h=>h.id===created.id),false)
  assert.equal((await user('/accounts/bookings',200))[0].status,'cancelled')
})
