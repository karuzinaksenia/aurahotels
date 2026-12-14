const { randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto')
const { promisify } = require('node:util')
const Router = require('./async-router')
const { z } = require('zod')
const { db, sessions, atomic, postgres } = require('./database')
const { today, membership } = require('./loyalty')
const { readCatalogue } = require('./catalogue-source')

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
  points: z.number().int().min(0).max(100000), total: z.number().int().nonnegative(),
  id: z.string().uuid(),
})
const invalid = res => res.status(400).json({ error: 'invalid' })
const conflict = res => res.status(409).json({ error: 'stale' })

async function loyalty(id, birthday, date, policy) {
  const { count } = await db.prepare('SELECT count(*) AS count FROM bookings WHERE owner=? AND cancelled=0 AND departure<=?').get(id, date)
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
  const hotels = new Set((await readCatalogue()).map(h => h.id))
  const insert = db.prepare('INSERT INTO favorites VALUES(?,?) ON CONFLICT DO NOTHING')
  await atomic(async () => {
    for (const id of parsed.data.ids) if (hotels.has(id)) await insert.run(req.owner, id)
  })
  res.json(null)
})

router.put('/accounts/favorites/:hotel', async (req, res) => {
  const { hotel } = req.params
  if (typeof req.body?.saved !== 'boolean' || !(await readCatalogue()).some(h => h.id === hotel)) return invalid(res)
  const sql = req.body.saved ? 'INSERT INTO favorites VALUES(?,?) ON CONFLICT DO NOTHING' : 'DELETE FROM favorites WHERE owner=? AND hotel=?'
  await db.prepare(sql).run(req.owner, hotel)
  res.json(null)
})

const unpack = row => ({ ...JSON.parse(row.details), cancelled: !!row.cancelled })
router.get('/accounts/bookings', async (req, res) => {
  res.json((await db.prepare('SELECT details,cancelled FROM bookings WHERE owner=? ORDER BY rowid DESC').all(req.owner)).map(unpack))
})

router.post('/accounts/bookings', async (req, res) => {
  const parsed = stay.safeParse(req.body)
  if (!parsed.success) return invalid(res)
  const { id, hotelId, roomId, checkIn, checkOut, guests, points, total } = parsed.data
  const hotel = (await readCatalogue()).find(h => h.id === hotelId)
  const room = hotel?.rooms?.find(r => r.id === roomId)
  const date = today()
  if (!room || guests > room.maxGuests || checkIn < date || checkOut <= checkIn) return invalid(res)
  const booking = await atomic(async () => {
    const { birthday } = await db.prepare('SELECT birthday FROM guests WHERE id=?' + (postgres ? ' FOR UPDATE' : '')).get(req.owner)
    const existing = await db.prepare('SELECT * FROM bookings WHERE id=?').get(id)
    if (existing) return existing.owner === req.owner ? unpack(existing) : null
    const club = await loyalty(req.owner, birthday, date, req.policy)
    const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000
    const subtotal = Math.round(room.price * nights * (100 - club.discount) / 100)
    if (points > club.points || subtotal - points !== total) return null
    const data = { id, hotelId, hotelName: hotel.name, roomName: room.name, checkIn, checkOut, guests, total, points, discount: club.discount, cancelled: false }
    await db.prepare('INSERT INTO bookings(id,owner,details,departure,"bonusYear",spent) VALUES(?,?,?,?,?,?)')
      .run(id, req.owner, JSON.stringify(data), checkOut, points ? club.gift.year : null, points)
    return data
  })
  if (!booking) return conflict(res)
  res.status(201).json(booking)
})

router.post('/accounts/bookings/:id/cancel', async (req, res) => {
  const result = await db.prepare('UPDATE bookings SET cancelled=1 WHERE id=? AND owner=? AND departure>?').run(req.params.id, req.owner, today())
  if (!result.changes) return res.status(404).json({ error: 'unavailable' })
  res.json(null)
})
module.exports = router
