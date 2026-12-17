const { randomUUID } = require('node:crypto')
const Router = require('./async-router')
const { z } = require('zod')
const { readHotels, addHotel, photoDirectory } = require('./hotels-store')
const { credentials, hasAdmins, verifyAdmin, addAdmin } = require('./admin-accounts')
const amenityGroups = require('../../src/aura-amenity-groups.json')

const router = Router()
const { sessions, digest, db, postgres } = require('./database')
const session = sessions('admin', 'auraAdminSession', 8)
const attempts = new Map()
const loginWindow = 15 * 60 * 1000
const photoPrefix = 'data:image/jpeg;base64,'
const hotelPhotoId = /^added-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const text = max => z.string().trim().min(1).max(max)
const price = z.number().int().min(1).max(10000000)
const capacity = z.number().int().min(1).max(6)
const room = z.object({
  name: z.object({ ru: text(80), en: text(80) }),
  price,
  stock: z.number().int().min(1).max(10000).default(5),
  maxGuests: capacity,
  amenities: z.array(z.enum(amenityGroups.room)).max(amenityGroups.room.length),
})
const propertyAmenities = [...amenityGroups.hotel, ...amenityGroups.policy, ...amenityGroups.location]
const hotelDetails = z.object({
  name: text(120),
  cityRu: text(80),
  cityEn: text(80),
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  photo: z.union([
    z.string().trim().max(2048).url().refine(value => value.startsWith('https://')),
    z.string().max(2800000).startsWith(photoPrefix),
  ]),
  amenities: z.array(z.enum(propertyAmenities)).max(propertyAmenities.length),
  rooms: z.array(room).min(1).max(12),
  stars: z.number().int().min(3).max(5),
  distance: z.number().min(0).max(500),
  type: z.enum(['hotel', 'boutique', 'resort', 'apartment', 'villa']),
  description: z.object({ ru: text(1000), en: text(1000) }),
})

async function isAdmin(request) {
  return Boolean(await session.owner(request))
}

async function requireAdmin(request, response, next) {
  response.set('Cache-Control', 'no-store')
  if (!await isAdmin(request)) return response.status(401).json({ error: 'admin_required' })
  return next()
}

router.get('/hotels/added', async (_request, response) => {
  response.set('Cache-Control', 'no-store').json(await readHotels())
})

router.get('/hotels/photos/:id', async (request, response) => {
  if (!hotelPhotoId.test(request.params.id)) return response.sendStatus(404)
  if (postgres) {
    const row = await db.prepare('SELECT photo FROM added_hotels WHERE id=?').get(request.params.id)
    if (!row?.photo) return response.sendStatus(404)
    return response.set('X-Content-Type-Options', 'nosniff').type('image/jpeg').send(row.photo)
  }
  return response.sendFile(request.params.id + '.jpg', {
    root: photoDirectory, maxAge: '1d', headers: { 'X-Content-Type-Options': 'nosniff' },
  })
})

router.get('/admin/session', async (request, response) => {
  session.probe(request, response)
  response.set('Cache-Control', 'no-store').json({ signedIn: await isAdmin(request) })
})

router.post('/admin/login', async (request, response, next) => {
  response.set('Cache-Control', 'no-store')
  try {
    if (!await hasAdmins()) return response.status(503).json({ error: 'admin_not_configured' })

    const now = Date.now()
    for (const [ip, attempt] of attempts) if (attempt.until <= now) attempts.delete(ip)
    const ip = request.ip
    const attempt = attempts.get(ip) ?? { count: 0, until: now + loginWindow }
    if (attempt.count >= 8) return response.status(429).json({ error: 'too_many_attempts' })
    attempt.count += 1
    attempts.set(ip, attempt)

    const parsed = credentials.safeParse(request.body)
    if (!parsed.success || !await verifyAdmin(parsed.data.email, parsed.data.password)) {
      return response.status(401).json({ error: 'wrong_credentials' })
    }

    if (attempts.get(ip) === attempt) attempts.delete(ip)
    await session.start(request, response, digest(parsed.data.email))
    return response.json({ signedIn: true })
  } catch (error) {
    return next(error)
  }
})

router.post('/admin/register', async (req, res, next) => {
  const result = credentials.extend({ code: z.string().regex(/^[a-f0-9]{48}$/) }).safeParse(req.body)
  if (!result.success) return res.status(400).json({ error: 'invalid_invite' })
  const { email, password, code } = result.data
  try {
    if (!await addAdmin(email, password, code)) return res.status(403).json({ error: 'invalid_invite' })
    await session.start(req, res, digest(email))
    res.status(201).json({ signedIn: true })
  } catch (error) {
    if (error.code === 'EEXIST') return res.status(409).json({ error: 'invalid_invite' })
    next(error)
  }
})

router.post('/admin/logout', async (req, res) => {
  await session.end(req, res)
  res.json({ signedIn: false })
})

router.post('/admin/hotels', async (request, response) => {
  if (!await isAdmin(request)) return response.status(401).json({ error: 'admin_required' })
  const parsed = hotelDetails.safeParse(request.body)
  if (!parsed.success) return response.status(400).json({ error: 'invalid_hotel' })
  const { photo, rooms, amenities, ...details } = parsed.data
  const city = details.cityEn.toLowerCase().replace(/\s+/g, '-')
  const id = 'added-' + randomUUID()
  let photoBytes
  if (photo.startsWith(photoPrefix)) {
    const encoded = photo.slice(photoPrefix.length)
    photoBytes = Buffer.from(encoded, 'base64')
    const valid = photoBytes.length >= 5 && photoBytes.length <= 2 * 1024 * 1024 &&
      photoBytes.toString('base64') === encoded && photoBytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) &&
      photoBytes.subarray(-2).equals(Buffer.from([0xff, 0xd9]))
    if (!valid) return response.status(400).json({ error: 'invalid_photo' })
  }
  const hotel = await addHotel({
    ...details, city, id, photo: photoBytes ? (process.env.AURA_COOKIE_PATH || request.baseUrl) + '/hotels/photos/' + id : photo,
    price: Math.min(...rooms.map(room => room.price)),
    maxGuests: Math.max(...rooms.map(room => room.maxGuests)),
    rooms: rooms.map(room => ({ ...room, id: randomUUID(), amenities: [...new Set(room.amenities)] })),
    rating: 0, amenities: [...new Set(amenities)], illustrative: false,
  }, photoBytes)
  return response.status(201).json(hotel)
})

module.exports = router
module.exports.requireAdmin = requireAdmin
