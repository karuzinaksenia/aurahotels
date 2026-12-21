const { randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto')
const { promisify } = require('node:util')
const Router = require('./async-router')
const { z } = require('zod')
const { db, sessions, atomic, postgres } = require('./database')
const { MAX_BONUS } = require('./feature-policy')
const { today, membership } = require('./loyalty')
const { getHotel } = require('./catalogue-index')

const stays = require('./stays')
const mail = require('./booking-mail')
const router = Router()
const derive = promisify(scrypt)
const session = sessions('guest', 'auraSession', 24 * 14)
const credentials = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(8).max(128),
})
const name = z.string().trim().min(2).max(80)
const registration = credentials.extend({ name })
const profile = z.object({
  name, city: z.string().trim().max(80),
  birthday: z.union([z.literal(''), z.string().date().refine(d => d >= '1900-01-01' && d <= today())]),
  avatar: z.union([z.literal(''), z.string().max(200000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/).refine(value => {
    const bytes = Buffer.from(value.slice(23), 'base64')
    return bytes.length > 4 && bytes.readUIntBE(0, 3) === 0xffd8ff && bytes.readUInt16BE(bytes.length - 2) === 0xffd9
  })]),
})
const stay = z.object({
  hotelId: z.string().min(1).max(128), roomId: z.string().min(1).max(128),
  checkIn: z.string().date(), checkOut: z.string().date(), guests: z.number().int().min(1).max(6),
  points: z.number().int().min(0).max(MAX_BONUS), total: z.number().int().nonnegative(),
  id: z.string().uuid(), language: z.enum(['ru', 'en']).optional(),
})
const invalid = res => res.status(400).json({ error: 'invalid' })
const conflict = res => res.status(409).json({ error: 'stale' })

async function loyalty(id, birthday, date, policy) {
  const upgrade = await stays.cutoff()
  const past = await db.prepare('SELECT details FROM bookings WHERE owner=? AND cancelled=0 AND departure<=?').all(id, date)
  const count = past.filter(row => stays.unpack(row, upgrade).status === 'completed').length
  const totals = await db.prepare('SELECT "bonusYear",sum(spent) AS spent FROM bookings WHERE owner=? AND cancelled=0 GROUP BY "bonusYear"').all(id)
  return membership(birthday, date, Number(count), year => Number(totals.find(t => t.bonusYear === year)?.spent ?? 0), policy)
}

async function account(id, policy) {
  const user = await db.prepare('SELECT id,email,name,birthday,city,avatar FROM guests WHERE id=?').get(id)
  if (!user) return null
  const favorites = (await db.prepare('SELECT hotel FROM favorites WHERE owner=?').all(id)).map(row => row.hotel)
  const birthdayLocked = !!await db.prepare('SELECT 1 FROM bookings WHERE owner=? AND spent>0').get(id)
  const date = today()
  return { ...user, favorites, birthdayLocked, today: date, loyalty: await loyalty(id, user.birthday, date, policy) }
}

router.get('/accounts/session', async (req, res) => {
  session.probe(req, res)
  const id = await session.owner(req)
  res.json(id ? await account(id, req.policy) : null)
})

router.post('/accounts/register', async (req, res, next) => {
  const parsed = registration.safeParse(req.body)
  if (!parsed.success) return invalid(res)
  const { email, password, name } = parsed.data
  try {
    const salt = randomBytes(16).toString('hex')
    const hash = (await derive(password, salt, 64)).toString('hex')
    const id = randomUUID()
    const result = await db.prepare('INSERT INTO guests(id,email,name,salt,"passwordHash") VALUES(?,?,?,?,?) ON CONFLICT(email) DO NOTHING').run(id,email,name,salt,hash)
    if (!result.changes) return res.status(409).json({ error: 'duplicate' })
    await session.start(req, res, id)
    res.status(201).json(await account(id, req.policy))
  } catch (error) { next(error) }
})

router.post('/accounts/login', async (req, res, next) => {
  const parsed = credentials.safeParse(req.body)
  if (!parsed.success) return invalid(res)
  const { email, password } = parsed.data
  try {
    const row = await db.prepare('SELECT id,salt,"passwordHash" FROM guests WHERE email=?').get(email)
    const actual = await derive(password, row?.salt || 'local-aura-session-placeholder', 64)
    const expected = row ? Buffer.from(row.passwordHash, 'hex') : Buffer.alloc(64)
    if (!timingSafeEqual(actual, expected) || !row) return res.status(401).json({ error: 'wrongCredentials' })
    await session.start(req, res, row.id)
    res.json(await account(row.id, req.policy))
  } catch (error) { next(error) }
})

router.post('/accounts/logout', async (req, res) => {
  await session.end(req, res)
  res.json(null)
})

router.use('/accounts', async (req, res, next) => {
  req.owner = await session.owner(req)
  if (!req.owner) return res.status(401).json({ error: 'login_required' })
  next()
})

router.put('/accounts/profile', async (req, res) => {
  const parsed = profile.safeParse(req.body)
  if (!parsed.success) return invalid(res)
  const { name, birthday, city, avatar } = parsed.data
  const changed = await atomic(async () => {
    if (postgres) await db.prepare('SELECT id FROM guests WHERE id=? FOR UPDATE').get(req.owner)
    return db.prepare(`UPDATE guests SET name=?,birthday=?,city=?,avatar=? WHERE id=?
      AND (birthday=? OR NOT EXISTS (SELECT 1 FROM bookings WHERE owner=? AND spent>0))`)
      .run(name, birthday, city, avatar, req.owner, birthday, req.owner)
  })
  if (!changed.changes) return conflict(res)
  res.json(await account(req.owner, req.policy))
})

router.post('/accounts/favorites/import', async (req, res) => {
  const parsed = z.object({ owner: z.literal(req.owner), ids: z.array(z.string().max(128)).max(1000) }).safeParse(req.body)
  if (!parsed.success) return invalid(res)
  const insert = db.prepare('INSERT INTO favorites SELECT ?,id FROM catalogue_hotels WHERE id=? ON CONFLICT DO NOTHING')
  await atomic(async () => {
    for (const id of parsed.data.ids) await insert.run(req.owner, id)
  })
  res.json(null)
})

router.put('/accounts/favorites/:hotel', async (req, res) => {
  const { hotel } = req.params
  if (typeof req.body?.saved !== 'boolean' || !await getHotel(hotel)) return invalid(res)
  const sql = req.body.saved ? 'INSERT INTO favorites SELECT ?,id FROM catalogue_hotels WHERE id=? ON CONFLICT DO NOTHING' : 'DELETE FROM favorites WHERE owner=? AND hotel=?'
  await db.prepare(sql).run(req.owner, hotel)
  res.json(null)
})

router.get('/accounts/bookings', async (req, res) => {
  const upgrade = await stays.cutoff()
  const rows = await db.prepare('SELECT b.details,b.cancelled,m.state FROM bookings b LEFT JOIN booking_mail m ON m.booking_id=b.id WHERE b.owner=? ORDER BY b.rowid DESC').all(req.owner)
  res.json(rows.map(row => stays.forGuest({ ...stays.unpack(row, upgrade), confirmationEmail: row.state ?? 'off' })))
})

router.post('/accounts/bookings', async (req, res) => {
  const parsed = stay.safeParse(req.body)
  if (!parsed.success) return invalid(res)
  const { id, hotelId, roomId, checkIn, checkOut, guests, points, total } = parsed.data
  const result = await atomic(async () => {
    await stays.lockHotel(hotelId)
    const { birthday } = await db.prepare('SELECT birthday FROM guests WHERE id=?' + (postgres ? ' FOR UPDATE' : '')).get(req.owner)
    const existing = await db.prepare('SELECT b.*,m.state FROM bookings b LEFT JOIN booking_mail m ON m.booking_id=b.id WHERE b.id=?').get(id)
    if (existing) {
      const previous = stays.unpack(existing, await stays.cutoff())
      if (existing.owner !== req.owner || Object.entries(parsed.data).some(([k,v]) => k !== 'language' && previous[k] !== v)) return { error: 'request_changed' }
      if (previous.status !== 'confirmed') return { error: 'request_changed' }
      return { booking: previous, confirmationEmail: existing.state ?? 'off' }
    }
    const hotel = await getHotel(hotelId)
    const room = hotel?.rooms?.find(r => r.id === roomId)
    const date = today()
    if (!room || guests > room.maxGuests || checkIn < date || checkOut <= checkIn) return { error: 'invalid' }
    const busy = await stays.active(checkIn, checkOut, hotelId)
    if (!stays.free(busy, hotelId, room, checkIn, checkOut)) return { error: 'sold_out' }
    const club = await loyalty(req.owner, birthday, date, req.policy)
    const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000
    const subtotal = Math.round(room.price * nights * (100 - club.discount) / 100)
    if (points > club.points || subtotal - points !== total) return { error: 'stale' }
    const booking = { ...parsed.data, hotelName: hotel.name, roomName: room.name, discount: club.discount,
      status: 'confirmed', paymentMethod: 'pay_at_property', language: parsed.data.language ?? 'ru',
      createdAt: new Date().toISOString(), cancelled: false }
    await db.prepare('INSERT INTO bookings(id,owner,details,departure,"bonusYear",spent) VALUES(?,?,?,?,?,?)')
      .run(id, req.owner, JSON.stringify(booking), checkOut, points ? club.gift.year : null, points)
    return { booking, confirmationEmail: await mail.enqueue(db, id), created: true }
  })
  if (result.error) return res.status(result.error === 'invalid' ? 400 : 409).json(result)
  if (result.created && result.confirmationEmail === 'queued') mail.wake()
  res.status(201).json(stays.forGuest({ ...result.booking, confirmationEmail: result.confirmationEmail }))
})

router.post('/accounts/bookings/:id/cancel', async (req, res) => {
  const code = await atomic(async () => {
    const b = await stays.load(req.params.id, req.owner)
    if (!b) return 404
    if (b.status === 'cancelled') return 200
    if (!stays.forGuest(b).canCancel) return 409
    await stays.save({ ...b, status: 'cancelled', changedAt: new Date().toISOString() })
    return 200
  })
  res.status(code).json(code === 200 ? null : { error: 'unavailable' })
})
module.exports = router
