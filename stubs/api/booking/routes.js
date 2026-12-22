const { db, atomic, postgres } = require('../db/database')
const { MAX_BONUS } = require('../platform/feature-policy')
const { today } = require('../profile/loyalty')
const { loyalty } = require('../profile/balance')
const { readCatalogue } = require('../catalog/catalogue-source')
const stays = require('./stays')
const mail = require('./booking-mail')
const { z } = require('zod')
const { getHotel } = require('../catalog/catalogue-index')
const router = require('../platform/async-router')()
const invalid = res => res.status(400).json({ error: 'invalid' })

const stay = z.object({
  hotelId: z.string().min(1).max(128), roomId: z.string().min(1).max(128),
  checkIn: z.string().date(), checkOut: z.string().date(), guests: z.number().int().min(1).max(6),
  points: z.number().int().min(0).max(MAX_BONUS), total: z.number().int().nonnegative(),
  id: z.string().uuid(), language: z.enum(['ru', 'en']).optional(),
})

router.get('/availability', async (req, res) => {
  const date = z.string().date()
  const { checkIn, checkOut } = req.query
  if (!date.safeParse(checkIn).success || !date.safeParse(checkOut).success || checkOut <= checkIn || checkIn < today()) {
    return res.status(400).json({ error: 'invalid_dates' })
  }
  const id = req.query.hotelId
  if (id !== undefined && typeof id !== 'string') return res.status(400).json({ error: 'invalid' })
  const busy = await stays.active(checkIn, checkOut, id)
  const hotels = id ? [await getHotel(id)].filter(Boolean) : await readCatalogue()
  res.json(Object.fromEntries(hotels.map(h => [h.id, Object.fromEntries(h.rooms.map(r =>
    [r.id, stays.free(busy, h.id, r, checkIn, checkOut)]))])))
})

router.get('/accounts/bookings', async (req, res) => {
  const date = today()
  const rows = await db.prepare('SELECT b.details,b.cancelled,m.state FROM bookings b LEFT JOIN booking_mail m ON m.booking_id=b.id WHERE b.owner=? ORDER BY b.rowid DESC').all(req.owner)
  res.json(rows.map(row => stays.forGuest({ ...stays.unpack(row, date), confirmationEmail: row.state ?? 'off' })))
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
      const previous = stays.unpack(existing)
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
