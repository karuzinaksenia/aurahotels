const { createHash } = require('node:crypto')
const { z } = require('zod')
const { db, postgres } = require('../db/database')
const { today } = require('../profile/loyalty')
const { amenities, mask, normalize, bookingHotel, getHotel } = require('./catalogue-index')
const router = require('../platform/async-router')()

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/)
const list = (item, max) => z.string().transform(value => value.split(',')).pipe(z.array(item).min(1).max(max)).optional()
const number = max => z.string().regex(/^\d+(\.\d+)?$/).pipe(z.coerce.number().max(max))
const query = z.object({
  limit: number(24).pipe(z.number().int().positive()).default('12'),
  cursor: z.string().regex(/^[A-Za-z0-9_-]{1,512}$/).optional(),
  sort: z.enum(['recommended','cheapFirst','expensiveFirst','bestRated','closest']).default('recommended'),
  destination: z.string().trim().max(100).optional(),
  guests: number(10000).pipe(z.number().int().positive()).default('1'),
  checkIn: z.string().date().optional(), checkOut: z.string().date().optional(),
  minPrice: number(1e9).optional(), maxPrice: number(1e9).optional(),
  minRating: number(5).optional(), maxDistance: number(100000).optional(),
  types: list(z.enum(['hotel','apartment','villa','resort','boutique']), 5),
  stars: list(number(5).pipe(z.number().int()), 6),
  amenities: list(z.enum(amenities), amenities.length),
  ids: list(id, 24),
}).strict().refine(q => (q.minPrice ?? 0) <= (q.maxPrice ?? Infinity) &&
  ((!q.checkIn && !q.checkOut) || (q.checkIn >= today() && q.checkOut > q.checkIn)))

// Measure peak occupancy on [arrival, departure). Merge departures and arrivals
// at the same boundary before the running sum, including legacy room names.
function availability(bind, from, until) {
  const field = key => postgres ? `(b.details::jsonb->>'${key}')` : `json_extract(b.details,'$.${key}')`
  const name = postgres ? "(b.details::jsonb->'roomName'->>'ru')" : "json_extract(b.details,'$.roomName.ru')"
  return `x.stock > (
    WITH busy AS (
      SELECT ${field('checkIn')} AS arrival,b.departure FROM bookings b
      WHERE b.cancelled=0 AND ${bookingHotel}=x.hotel AND b.departure>${bind(from)}
        AND ${field('checkIn')}<${bind(until)}
        AND COALESCE(${field('status')},'confirmed') IN ('pending','confirmed','checkedIn')
        AND (${field('roomId')}=x.id OR (${field('roomId')} IS NULL AND (${name} IS NULL OR ${name}=x.title)))
    ), events AS (
      SELECT CASE WHEN arrival<${bind(from)} THEN ${bind(from)} ELSE arrival END AS day,1 AS delta FROM busy
      UNION ALL SELECT departure,-1 FROM busy
    ), nights AS (SELECT SUM(SUM(delta)) OVER (ORDER BY day) AS n FROM events GROUP BY day)
    SELECT COALESCE(MAX(n),0) FROM nights)`
}

function decodeCursor(cursor, signature) {
  try {
    const [key, value, hotel] = JSON.parse(Buffer.from(cursor, 'base64url').toString())
    if (key === signature && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER && id.safeParse(hotel).success) return [value, hotel]
  } catch { /* malformed cursor */ }
}

async function search({ cursor, ...q }, withReviews = true) {
  const signature = createHash('sha256').update(JSON.stringify([q,withReviews])).digest('hex').slice(0,24)
  const after = cursor && decodeCursor(cursor, signature)
  if (cursor && !after) return null
  if (after && (q.sort === 'recommended' || q.sort.endsWith('First')) && !Number.isSafeInteger(after[0])) return null
  if (after && q.sort.endsWith('First') && after[0] > 1e9) return null
  const values = []
  const bind = value => { values.push(value); return '?' }
  const filters = []
  const rating = withReviews ? 'h.rating' : 'h.base_rating'
  const destination = normalize(q.destination || '')
  // The assistant can supply a country alongside a city with an ambiguous name.
  if (q.country) filters.push(`h.country=${bind(q.country)}`)
  if (destination.startsWith('country:')) filters.push(`h.country=${bind(destination.slice(8).toUpperCase())}`)
  else if (destination) filters.push(`h.city IN (SELECT city FROM catalogue_cities WHERE city=${bind(destination)}
    OR ru_key=${bind(destination)} OR en_key=${bind(destination)})`)
  if (q.minRating != null) filters.push(`${rating}>=${bind(q.minRating)}`)
  if (q.maxDistance != null) filters.push(`h.distance<=${bind(q.maxDistance)}`)
  if (q.types) filters.push(`h.category IN (${q.types.map(bind)})`)
  if (q.stars) filters.push(`h.stars IN (${q.stars.map(bind)})`)
  if (q.ids) filters.push(`h.id IN (${q.ids.map(bind)})`)

  // Only short, explicitly ordered collections need a custom ranking.
  const orderedIds = q.ids && q.sort === 'recommended'
  const rank = orderedIds ? `CASE h.id ${q.ids.map((_, i) => `WHEN ? THEN ${i}`).join(' ')} END` : 'h.position'
  const priceSort = ['cheapFirst','expensiveFirst'].includes(q.sort)
  const key = { recommended: rank, cheapFirst: 'r.price', expensiveFirst: 'r.price',
    bestRated: rating, closest: 'COALESCE(h.distance,1000000)' }[q.sort]
  const tie = priceSort ? 'r.hotel' : 'h.id'
  const desc = ['expensiveFirst','bestRated'].includes(q.sort)
  const dir = desc ? 'DESC' : 'ASC'
  const op = desc ? '<' : '>'
  if (priceSort && q.minPrice != null) filters.push(`r.price>=${bind(Math.ceil(q.minPrice))}`)
  if (priceSort && q.maxPrice != null) filters.push(`r.price<=${bind(Math.floor(q.maxPrice))}`)
  if (after) {
    if (orderedIds) values.push(...q.ids)
    filters.push(q.sort === 'recommended' ? `${key}>${bind(after[0])}`
      : `(${key},${tie}) ${op} (${bind(after[0])},${bind(after[1])})`)
  }

  // Price, capacity, availability and all amenities must match ONE room.
  const roomStart = values.length
  const room = ['x.hotel=h.id','x.stock>0',`x.guests>=${bind(q.guests)}`]
  if (q.minPrice != null) room.push(`x.price>=${bind(Math.ceil(q.minPrice))}`)
  if (q.maxPrice != null) room.push(`x.price<=${bind(Math.floor(q.maxPrice))}`)
  if (q.amenities) {
    const bits = mask(q.amenities)
    room.push(`(x.amenities & ${bind(bits)})=${bind(bits)}`)
  }
  if (q.checkIn) room.push(availability(bind, q.checkIn, q.checkOut))
  // Start with the index matching the sort. LATERAL lets PostgreSQL stop after
  // the first eligible room per hotel instead of hashing the entire room table.
  let from = 'catalogue_hotels h JOIN catalogue_rooms r ON r.hotel=h.id'
  const lateral = postgres && !priceSort
  const choice = `SELECT x.id${lateral ? ',x.price' : ''} FROM catalogue_rooms x WHERE ${room.join(' AND ')} ORDER BY x.price,x.seq LIMIT 1`
  if (lateral) {
    // Choice placeholders occur before WHERE, after the optional collection rank.
    const roomArgs = values.splice(roomStart)
    values.unshift(...roomArgs)
    from = `catalogue_hotels h CROSS JOIN LATERAL (${choice}) r`
  } else {
    if (postgres && !q.destination && !q.ids) {
      from = 'catalogue_rooms r CROSS JOIN LATERAL (SELECT * FROM catalogue_hotels WHERE id=r.hotel LIMIT 1) h'
    }
    filters.push(`r.id=(${choice})`)
  }
  const sql = `SELECT h.card, ${rating} AS rating, r.id AS room, r.price, ${key} AS rank_value
    FROM ${from} WHERE ${filters.join(' AND ') || 'TRUE'}
    ORDER BY rank_value ${dir}${q.sort === 'recommended' ? '' : ', '+tie+' '+dir} LIMIT ?`
  const rows = await db.prepare(sql).all(...(orderedIds ? q.ids : []), ...values, q.limit+1)
  const more = rows.length > q.limit
  if (more) rows.pop()
  const items = rows.map(row => ({ ...JSON.parse(row.card), rating: row.rating, price: row.price, matchingRoomId: row.room }))
  const nextCursor = more ? Buffer.from(JSON.stringify([signature, Number(rows.at(-1).rank_value), items.at(-1).id])).toString('base64url') : null
  return { items, nextCursor }
}

router.get('/hotels/search', async (req, res) => {
  const parsed = query.safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_search' })
  const page = await search(parsed.data, req.policy.hotelReviews)
  if (!page) return res.status(400).json({ error: 'invalid_cursor' })
  res.json(page)
})

// A correction can move the last hotel away. Only suggest destinations still in use.
const usedCity = 'EXISTS (SELECT 1 FROM catalogue_hotels h WHERE h.city=catalogue_cities.city)'
const cityFields = 'city,ru AS "cityRu",en AS "cityEn",country'
router.get('/hotels/cities', async (req, res) => {
  const prefix = z.string().trim().min(1).max(100).safeParse(req.query.prefix)
  if (!prefix.success) return res.status(400).json({ error: 'invalid_prefix' })
  const low = normalize(prefix.data)
  const high = low + String.fromCodePoint(0x10ffff)
  const rows = await db.prepare(`SELECT ${cityFields} FROM catalogue_cities
    WHERE ((ru_key>=? AND ru_key<?) OR (en_key>=? AND en_key<?) OR city=?) AND ${usedCity} LIMIT 24`).all(low, high, low, high, low)
  res.json(rows)
})

router.get('/hotels/options', async (_req, res) => {
  const cities = await db.prepare(`SELECT ${cityFields} FROM catalogue_cities WHERE ${usedCity} ORDER BY city LIMIT 65`).all()
  const countries = await db.prepare('SELECT code FROM catalogue_countries WHERE EXISTS (SELECT 1 FROM catalogue_hotels h WHERE h.country=code) ORDER BY code LIMIT 676').all()
  const { price, distance } = await db.prepare(`SELECT (SELECT MAX(price) FROM catalogue_rooms) AS price,
    (SELECT COALESCE(distance,0) FROM catalogue_hotels WHERE distance IS NOT NULL
      ORDER BY COALESCE(distance,1000000) DESC LIMIT 1) AS distance`).get()
  res.json({ cities: cities.slice(0,64), moreCities: cities.length > 64, countries: countries.map(c => c.code),
    priceLimit: Math.ceil(price / 5000) * 5000, distanceLimit: Math.ceil(Math.max(30,distance || 0)/5)*5 })
})

router.get('/hotels/details/:id', async (req, res) => {
  const hotel = await getHotel(req.params.id, req.policy.hotelReviews)
  if (!hotel) return res.status(404).json({ error: 'not_found' })
  res.json(hotel)
})

router.get('/hotels/cards', async (req, res) => {
  const parsed = list(id,24).safeParse(req.query.ids)
  if (!parsed.data) return res.status(400).json({ error: 'invalid_ids' })
  const ids = [...new Set(parsed.data)]
  const rows = await db.prepare(`SELECT id,card FROM catalogue_hotels WHERE id IN (${ids.map(() => '?')})`).all(...ids)
  const cards = new Map(rows.map(row => [row.id,JSON.parse(row.card)]))
  res.json(ids.flatMap(key => cards.get(key) ?? []))
})

module.exports = { router, search }
