const { randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto')
const { promisify } = require('node:util')
const Router = require('../platform/async-router')
const { z } = require('zod')
const { db, sessions, atomic, postgres } = require('../db/database')
const { today } = require('./loyalty')
const { loyalty } = require('./balance')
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
const invalid = res => res.status(400).json({ error: 'invalid' })
const conflict = res => res.status(409).json({ error: 'stale' })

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

// Mount after the /accounts session check. Public availability stays accessible.
router.use(require('../favorites/routes'))
router.use(require('../booking/routes'))
module.exports = router
