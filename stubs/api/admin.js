const { createHash, randomBytes, randomUUID } = require('node:crypto')
const { Router } = require('express')
const { z } = require('zod')
const { readHotels, addHotel, photoDirectory } = require('./hotels-store')
const { credentials, hasAdmins, verifyAdmin } = require('./admin-accounts')
const amenityGroups = require('../../src/aura-amenity-groups.json')

const router = Router()
const cookie = 'auraAdminSession'
const lifetime = 8 * 60 * 60 * 1000
const sessions = new Map()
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

function digest(value) {
  return createHash('sha256').update(value).digest()
}

function sessionKey(request) {
  const token = request.cookies?.[cookie]
  return typeof token === 'string' ? digest(token).toString('hex') : undefined
}

function isAdmin(request) {
  return (sessions.get(sessionKey(request)) ?? 0) > Date.now()
}

function requireAdmin(request, response, next) {
  response.set('Cache-Control', 'no-store')
  if (!isAdmin(request)) return response.status(401).json({ error: 'admin_required' })
  return next()
}

router.get('/hotels/added', (_request, response) => {
  response.set('Cache-Control', 'no-store').json(readHotels())
})

router.get('/hotels/photos/:id', (request, response) => {
  if (!hotelPhotoId.test(request.params.id)) return response.sendStatus(404)
  return response.sendFile(request.params.id + '.jpg', {
    root: photoDirectory, maxAge: '1d', headers: { 'X-Content-Type-Options': 'nosniff' },
  })
})

router.get('/admin/session', (request, response) => {
  response.set('Cache-Control', 'no-store').json({ signedIn: isAdmin(request) })
})

router.post('/admin/login', async (request, response, next) => {
  response.set('Cache-Control', 'no-store')
  try {
    if (!hasAdmins()) return response.status(503).json({ error: 'admin_not_configured' })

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
    sessions.delete(sessionKey(request))
    for (const [key, expires] of sessions) if (expires <= now) sessions.delete(key)
    const token = randomBytes(32).toString('hex')
    sessions.set(digest(token).toString('hex'), now + lifetime)
    return response.cookie(cookie, token, {
      httpOnly: true, sameSite: 'strict', secure: request.secure, path: '/api/admin', maxAge: lifetime,
    }).json({ signedIn: true })
  } catch (error) {
    return next(error)
  }
})

router.post('/admin/logout', (request, response) => {
  sessions.delete(sessionKey(request))
  response.clearCookie(cookie, { path: '/api/admin', httpOnly: true, sameSite: 'strict', secure: request.secure })
    .json({ signedIn: false })
})

router.post('/admin/hotels', (request, response) => {
  if (!isAdmin(request)) return response.status(401).json({ error: 'admin_required' })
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
  const hotel = addHotel({
    ...details, city, id, photo: photoBytes ? request.baseUrl + '/hotels/photos/' + id : photo,
    price: Math.min(...rooms.map(room => room.price)),
    maxGuests: Math.max(...rooms.map(room => room.maxGuests)),
    rooms: rooms.map(room => ({ ...room, id: randomUUID(), amenities: [...new Set(room.amenities)] })),
    rating: 0, amenities: [...new Set(amenities)], illustrative: false,
  }, photoBytes)
  return response.status(201).json(hotel)
})

module.exports = router
module.exports.requireAdmin = requireAdmin
