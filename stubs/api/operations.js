const { z } = require('zod')
const { requireAdmin } = require('./admin')
const { db, atomic } = require('./database')
const { today } = require('./loyalty')
const { getHotel, saveHotel } = require('./catalogue-index')
const { readCatalogue, applySettings } = require('./catalogue-source')
const { cityCode } = require('./cities')
const stays = require('./stays')
const router = require('./async-router')()

const text = max => z.string().trim().min(1).max(max)
const settings = z.object({
  city: cityCode.optional(),
  revision: z.number().int().nonnegative(), name: text(120), stars: z.union([z.literal(0), z.number().int().min(3).max(5)]),
  description: z.object({ ru: text(4000), en: text(4000) }),
  rooms: z.array(z.object({
    id: text(128), stock: z.number().int().min(1).max(10000), price: z.number().int().min(1).max(10000000), closed: z.boolean(),
  })).min(1).max(12),
})

router.get('/hotels/inventory', async (_req, res) => {
  const hotels = await readCatalogue()
  res.json(hotels.map(({ id, name, city, stars, description, rooms, revision, price }) => ({ id, name, city, stars, description, rooms, revision, price })))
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

router.put('/admin/hotels/:id', requireAdmin, async (req, res) => {
  const { id } = req.params
  const parsed = settings.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid' })
  const patch = parsed.data
  const result = await atomic(async () => {
    await stays.lockHotel(id)
    const hotel = await getHotel(id)
    if (!hotel || patch.rooms.length !== hotel.rooms.length || hotel.rooms.some(r => !patch.rooms.some(s => s.id === r.id))) return 'invalid'
    if (patch.revision !== hotel.revision) return 'stale'
    const from = today()
    const active = await stays.active(from, undefined, id)
    for (const room of hotel.rooms) {
      const edit = patch.rooms.find(r => r.id === room.id)
      if (edit.stock < room.stock && edit.stock < stays.peak(active, id, room, from)) return 'occupied'
    }
    // Older clients omit the city when updating room prices.
    patch.city ??= hotel.city
    patch.revision++
    await db.prepare('INSERT INTO hotel_settings(id,settings) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET settings=excluded.settings')
      .run(id, JSON.stringify(patch))
    await saveHotel(applySettings(hotel, patch))
  })
  if (result) return res.status(result === 'invalid' ? 400 : 409).json({ error: result })
  res.json(patch)
})

router.post('/admin/bookings/:id', requireAdmin, async (req, res) => {
  const result = await atomic(async () => {
    const b = await stays.load(req.params.id)
    if (!b) return 404
    const status = req.body?.status
    if (!stays.actions(b).includes(status)) return 409
    await stays.save({ ...b, status, changedAt: new Date().toISOString() })
    return 200
  })
  res.status(result).json(result === 200 ? null : { error: 'unavailable' })
})

router.get('/admin/bookings', requireAdmin, async (_req, res) => {
  const date = today()
  const upgrade = await stays.cutoff()
  const rows = await db.prepare('SELECT details,cancelled,name,email FROM bookings JOIN guests ON guests.id=bookings.owner ORDER BY bookings.rowid DESC').all()
  const bookings = rows.map(row => {
    const b = stays.unpack(row, upgrade)
    return { ...b, name: row.name, email: row.email, actions: stays.actions(b, date) }
  })
  const count = await db.prepare('SELECT count(*) AS n FROM guests').get()
  const hotels = await readCatalogue()
  const active = await stays.active(date)
  const popularity = new Map()
  for (const b of bookings) {
    if (!b.cancelled) popularity.set(b.hotelId, (popularity.get(b.hotelId) ?? 0) + 1)
  }
  const stats = hotels.map(h => {
    const rooms = h.rooms.map(r => {
      const occupied = stays.peak(active, h.id, r, date, new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10))
      return { id: r.id, stock: r.stock, occupied, free: r.closed ? 0 : Math.max(0, r.stock - occupied) }
    })
    return { id: h.id, name: h.name, rooms, count: popularity.get(h.id) ?? 0 }
  })
  res.json({ date, guests: Number(count.n), bookings, stats })
})
module.exports = router
