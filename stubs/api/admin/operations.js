const { randomUUID } = require('node:crypto')
const { z } = require('zod')
const { requireAdmin } = require('./admin')
const { db, atomic } = require('../db/database')
const { today } = require('../profile/loyalty')
const { getHotel, saveHotel } = require('../catalog/catalogue-index')
const { applySettings } = require('../catalog/catalogue-source')
const { resolveCity } = require('../catalog/cities')
const stays = require('../booking/stays')
const router = require('../platform/async-router')()
const amenities = require('../../../src/features/catalog/data/aura-amenity-groups.json').room
const text = max => z.string().trim().min(1).max(max)
const revision = z.number().int().nonnegative()
const fields = {
  name: z.object({ ru: text(80), en: text(80) }),
  maxGuests: z.number().int().min(1).max(6),
  amenities: z.array(z.enum(amenities)).max(amenities.length),
}
const rates = {
  stock: z.number().int().min(1).max(10000), price: z.number().int().min(1).max(10000000), closed: z.boolean().default(false),
}
const settings = z.object({
  city: text(100).optional(), type: z.enum(['hotel','boutique','resort','apartment','villa']).optional(),
  revision, name: text(120), stars: z.union([z.literal(0), z.number().int().min(3).max(5)]),
  description: z.object({ ru: text(4000), en: text(4000) }),
  rooms: z.array(z.union([
    z.object(fields).partial().extend({ id: text(128), ...rates }),
    z.object({ id: z.undefined(), ...fields, ...rates }),
  ])).min(1).max(12),
})

router.use(require('./reports'))
// Bounded compatibility response for older versions of the site.
router.get('/hotels/inventory', async (_req, res) => {
  const rows = await db.prepare('SELECT details FROM catalogue_hotels ORDER BY position LIMIT 100').all()
  res.json(rows.map(row => JSON.parse(row.details)))
})

async function persist(id, settings) {
  await db.prepare('INSERT INTO hotel_settings(id,settings) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET settings=excluded.settings')
    .run(id, JSON.stringify(settings))
}
function updateRooms(changes, hotel, active, date) {
  const rooms = []
  for (const change of changes) {
    const current = hotel.rooms.find(r => r.id === change.id)
    if (change.id && (!current || rooms.some(r => r.id === change.id))) return 'invalid'
    const room = { ...current, ...change, id: change.id ?? randomUUID() }
    if (rooms.some(r => r.name.ru.toLowerCase() === room.name.ru.toLowerCase())) return 'duplicate'
    rooms.push(room)
  }
  for (const room of hotel.rooms) {
    const edit = rooms.find(r => r.id === room.id)
    const peak = stays.peak(active,hotel.id,room,date)
    if (!peak) continue
    if (!edit || edit.stock < peak) return 'occupied'
    for (const booking of active) {
      if (booking.roomId ? booking.roomId !== room.id : booking.roomName && booking.roomName.ru !== room.name.ru) continue
      if (booking.guests > edit.maxGuests || (!booking.roomId && edit.name.ru !== room.name.ru)) return 'occupied'
    }
  }
  return rooms
}

router.put('/admin/hotels/:id', requireAdmin, async (req, res) => {
  const { id } = req.params
  const patch = settings.safeParse(req.body).data
  if (!patch) return res.status(400).json({ error: 'invalid' })
  const result = await atomic(async () => {
    await stays.lockHotel(id)
    const hotel = await getHotel(id)
    if (!hotel) return 'missing'
    if (patch.revision !== hotel.revision) return 'stale'
    const location = await resolveCity(patch.city ?? hotel.city, req.body.newCity)
    if (!location) return 'invalid_city'
    const date = today()
    const rooms = updateRooms(patch.rooms,hotel,await stays.active(date,undefined,id),date)
    if (typeof rooms === 'string') return rooms
    Object.assign(patch,location,{ type: patch.type ?? hotel.type, rooms, fullRooms: true, revision: hotel.revision + 1 })
    await persist(id,patch)
    await saveHotel(applySettings(hotel, patch))
  })
  if (result) return res.status(result === 'missing' ? 404 : ['stale','occupied'].includes(result) ? 409 : 400).json({ error: result })
  res.json(patch)
})

// Keep the original data and booking snapshots. A tombstone prevents the seed
// or a legacy catalogue reader from reintroducing a removed hotel.
router.delete('/admin/hotels/:id', requireAdmin, async (req,res) => {
  const { id } = req.params
  if (!revision.safeParse(req.body?.revision).success) return res.status(400).json({ error: 'invalid' })
  const result = await atomic(async () => {
    await stays.lockHotel(id)
    const hotel = await getHotel(id)
    if (!hotel) return 'missing'
    if (hotel.revision !== req.body.revision) return 'stale'
    if ((await stays.active(today(),undefined,id)).length) return 'occupied'
    await persist(id,{ ...hotel, fullRooms: true, deleted: true, revision: hotel.revision + 1 })
    await db.prepare('DELETE FROM catalogue_hotels WHERE id=?').run(id)
    await db.prepare('DELETE FROM favorites WHERE hotel=?').run(id)
  })
  if (result) return res.status(result === 'missing' ? 404 : 409).json({ error: result })
  res.json(null)
})

router.post('/admin/bookings/:id', requireAdmin, async (req, res) => {
  const result = await atomic(async () => {
    const b = await stays.load(req.params.id)
    if (!b) return 404
    if (req.body?.status !== 'cancelled' || !stays.actions(b).includes('cancelled')) return 409
    await stays.save({ ...b, status: 'cancelled', changedAt: new Date().toISOString() })
    return 200
  })
  res.status(result).json(result === 200 ? null : { error: 'unavailable' })
})
module.exports = router
