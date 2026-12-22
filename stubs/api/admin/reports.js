const { db, postgres } = require('../db/database')
const { bookingHotel, normalize } = require('../catalog/catalogue-index')
const { today } = require('../profile/loyalty')
const { requireAdmin } = require('./admin')
const stays = require('../booking/stays')
const { z } = require('zod')
const router = require('../platform/async-router')()
const pageSize = 10
const page = z.object({
  cursor: z.string().regex(/^[1-9]\d{0,15}$/).refine(n => Number.isSafeInteger(Number(n))).optional(),
  q: z.string().trim().max(120).default(''),
})
const filter = page.extend({ status: z.enum(['confirmed','completed','cancelled','']).default('') })
const field = key => postgres ? `(b.details::jsonb->>'${key}')` : `json_extract(b.details,'$.${key}')`
const valid = `b.cancelled=0 AND COALESCE(${field('status')},'confirmed') NOT IN ('cancelled','rejected')`
const status = `CASE WHEN NOT (${valid}) THEN 'cancelled'
  WHEN b.departure<=? OR ${field('status')}='completed' THEN 'completed' ELSE 'confirmed' END`

function slice(rows) {
  const nextCursor = rows.length > pageSize ? String(rows[pageSize - 1].position) : null
  return { items: rows.slice(0,pageSize), nextCursor }
}

router.get('/admin/bookings', requireAdmin, async (req, res) => {
  const query = filter.safeParse(req.query).data
  if (!query) return res.status(400).json({ error: 'invalid' })
  const date = today()
  const where = [], values = []
  if (query.cursor) { where.push('b.rowid<?'); values.push(query.cursor) }
  if (query.status) { where.push(status + '=?'); values.push(date,query.status) }
  if (query.q) {
    // SQLite's lower() only handles ASCII. Use its registered Unicode function.
    const lower = postgres ? 'lower' : 'aura_lower'
    const text = `g.name || ' ' || g.email || ' ' || b.id || ' ' || COALESCE(${field('hotelName')},'') || ' ' || ${field('checkIn')} || ' ' || b.departure`
    where.push(`${lower}(${text}) LIKE ? ESCAPE '!'`)
    values.push('%' + query.q.toLowerCase().replace(/[!%_]/g,'!$&') + '%')
  }
  const rows = await db.prepare(`SELECT b.rowid AS position,b.details,b.cancelled,g.name,g.email FROM bookings b
    JOIN guests g ON g.id=b.owner ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY b.rowid DESC LIMIT 11`).all(...values)
  const { items,nextCursor } = slice(rows)
  const bookings = items.map(row => {
    const b = stays.unpack(row, date)
    return { ...b, name: row.name, email: row.email, actions: stays.actions(b, date) }
  })
  res.json({ date, bookings, nextCursor, stats: [] })
})

// Position is indexed and stable through edits. Fetch rooms only for this page.
async function hotelPage(query) {
  const q = normalize(query.q)
  const rows = await db.prepare(`SELECT position,details FROM catalogue_hotels
    WHERE position>? ${q ? "AND name_key LIKE ? ESCAPE '!'" : ''}
    ORDER BY position LIMIT 11`).all(query.cursor ?? 0,...(q ? ['%' + q.replace(/[!%_]/g,'!$&') + '%'] : []))
  const { items,nextCursor } = slice(rows)
  const hotels = items.map(r => JSON.parse(r.details))
  const date = today()
  const tomorrow = new Date(Date.parse(date) + 86400000).toISOString().slice(0,10)
  const busy = hotels.length ? await db.prepare(`SELECT b.details FROM bookings b
    WHERE ${valid} AND b.departure>? AND ${field('checkIn')}<=? AND ${bookingHotel} IN (${hotels.map(()=>'?')})`)
    .all(date,date,...hotels.map(h=>h.id)) : []
  const active = busy.map(row=>JSON.parse(row.details))
  return { nextCursor, date, items: hotels.map(h => ({
    ...h, rooms: h.rooms.map(r => ({ ...r, occupied: stays.peak(active,h.id,r,date,tomorrow) })),
  })) }
}

router.get('/admin/hotels', requireAdmin, async (req,res) => {
  const query = page.safeParse(req.query).data
  if (!query) return res.status(400).json({ error: 'invalid' })
  res.json(await hotelPage(query))
})

router.get('/admin/analytics', requireAdmin, async (req,res) => {
  const date = today()
  const totals = await db.prepare(`SELECT ${status} AS state, COUNT(*) AS n FROM bookings b GROUP BY 1`).all(date)
  const counts = { confirmed: 0, completed: 0, cancelled: 0 }
  for (const row of totals) counts[row.state] = Number(row.n)
  const guests = Number((await db.prepare('SELECT COUNT(*) AS n FROM guests').get()).n)
  const leaders = await db.prepare(`SELECT h.id,h.card,t.n FROM
    (SELECT ${bookingHotel} AS hotel, COUNT(*) AS n FROM bookings b WHERE ${valid} GROUP BY 1) t
    JOIN catalogue_hotels h ON h.id=t.hotel ORDER BY t.n DESC,h.id LIMIT 5`).all()
  const popular = leaders.map(h => ({ id: h.id, name: JSON.parse(h.card).name, count: Number(h.n) }))
  res.json({ counts, guests, popular })
})

router.get('/admin/occupancy', requireAdmin, async (req,res) => {
  const query = page.safeParse(req.query).data
  if (!query) return res.status(400).json({ error: 'invalid' })
  const { items,...rest } = await hotelPage(query)
  res.json({ ...rest, items: items.map(h => ({
    id: h.id, name: h.name, occupied: h.rooms.reduce((n,r)=>n+r.occupied,0),
    total: h.rooms.reduce((n,r)=>n+r.stock,0),
  })) })
})
module.exports = router
