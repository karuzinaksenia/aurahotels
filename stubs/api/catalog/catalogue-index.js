// Persistent search projection. Never hydrate the catalogue on a page request.
const { db, atomic, postgres } = require('../db/database')
const { builtInHotels, applySettings } = require('./catalogue-source')
const { readHotels } = require('./hotels-store')
const { reviews, summarizeRatings } = require('../reviews/review-store')
const amenities = Object.values(require('../../../src/features/catalog/data/aura-amenity-groups.json')).flat()
const mask = list => amenities.reduce((n, a, i) => list.includes(a) ? n | (1 << i) : n, 0)
const normalize = value => value.trim().toLowerCase().replace(/ё/g, 'е')
const bookingHotel = postgres ? "(details::jsonb->>'hotelId')" : "json_extract(details,'$.hotelId')"

const schema = [
  'CREATE TABLE IF NOT EXISTS catalogue_versions (version INTEGER PRIMARY KEY)',
  `CREATE TABLE IF NOT EXISTS catalogue_hotels (
    id TEXT PRIMARY KEY, position ${postgres ? 'BIGSERIAL UNIQUE' : 'INTEGER UNIQUE'} NOT NULL,
    name_key TEXT NOT NULL, city TEXT NOT NULL, country TEXT NOT NULL, category TEXT NOT NULL, stars INTEGER NOT NULL,
    distance DOUBLE PRECISION, base_rating DOUBLE PRECISION NOT NULL, rating DOUBLE PRECISION NOT NULL,
    reviews INTEGER NOT NULL, card TEXT NOT NULL, details TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS catalogue_rooms (
    hotel TEXT REFERENCES catalogue_hotels(id) ON DELETE CASCADE,
    id TEXT NOT NULL, seq INTEGER NOT NULL, title TEXT NOT NULL, price INTEGER NOT NULL,
    guests INTEGER NOT NULL, amenities INTEGER NOT NULL, stock INTEGER NOT NULL,
    PRIMARY KEY (hotel,id))`,
  'CREATE TABLE IF NOT EXISTS catalogue_countries (code TEXT PRIMARY KEY)',
  `CREATE TABLE IF NOT EXISTS catalogue_cities (
    city TEXT PRIMARY KEY, ru TEXT NOT NULL, en TEXT NOT NULL, country TEXT NOT NULL,
    ru_key TEXT ${postgres ? 'COLLATE "C"' : ''} NOT NULL, en_key TEXT ${postgres ? 'COLLATE "C"' : ''} NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS cities_ru ON catalogue_cities(ru_key)',
  'CREATE INDEX IF NOT EXISTS cities_en ON catalogue_cities(en_key)',
  'CREATE INDEX IF NOT EXISTS hotel_name ON catalogue_hotels(name_key)',
  'CREATE INDEX IF NOT EXISTS hotel_city ON catalogue_hotels(city,position)',
  'CREATE INDEX IF NOT EXISTS hotel_country ON catalogue_hotels(country,position)',
  'CREATE INDEX IF NOT EXISTS hotel_rating ON catalogue_hotels(rating,id)',
  'CREATE INDEX IF NOT EXISTS hotel_distance ON catalogue_hotels(COALESCE(distance,1000000),id)',
  'CREATE INDEX IF NOT EXISTS room_price ON catalogue_rooms(price,hotel)',
  'CREATE INDEX IF NOT EXISTS room_choice ON catalogue_rooms(hotel,price,seq)',
  `CREATE INDEX IF NOT EXISTS stays_by_hotel ON bookings(${bookingHotel},departure) WHERE cancelled=0`,
  ...(postgres ? [`CREATE INDEX IF NOT EXISTS review_hotel ON documents(kind,(payload->>'hotelId'))`] : []),
]

async function insertRows(table, fields, rows, conflict = '') {
  if (!rows.length) return
  const tuple = '(' + fields.map(() => '?').join(',') + ')'
  await db.prepare(`INSERT INTO ${table} (${fields.join(',')}) VALUES ${rows.map(() => tuple).join(',')} ${conflict}`)
    .run(...rows.flat())
}

async function writeHotels(hotels, ratings, first) {
  const cities = new Map(), cards = [], rooms = []
  for (const h of hotels) {
    const { id, name, city, cityRu, cityEn, type, stars, distance, demo, photo, description, maxGuests } = h
    const country = h.country ?? ''
    cities.set(city, [city, cityRu, cityEn, country, normalize(cityRu), normalize(cityEn)])
    const card = { id, name, city, cityRu, cityEn, country, type, stars, distance, demo, photo, description, maxGuests,
      price: h.price, illustrative: false }
    const base = h.catalogueRating ?? 0
    const { rating = base, reviewCount = 0 } = ratings[id] ?? {}
    cards.push([id, normalize(name), city, country, type, stars, distance ?? null, base, rating, reviewCount,
      JSON.stringify(card), JSON.stringify(h), ...(postgres ? [] : [first++])])
    h.rooms.forEach((room, i) => {
      rooms.push([id, room.id, i, room.name.ru, room.price, room.maxGuests,
        mask([...h.amenities, ...room.amenities]), room.closed ? 0 : room.stock])
    })
  }
  const codes = [...new Set(hotels.map(h => h.country).filter(Boolean))]
  await insertRows('catalogue_countries', ['code'], codes.map(code => [code]), 'ON CONFLICT DO NOTHING')
  await insertRows('catalogue_cities', ['city','ru','en','country','ru_key','en_key'], [...cities.values()],
    'ON CONFLICT(city) DO UPDATE SET ru=excluded.ru,en=excluded.en,country=excluded.country,ru_key=excluded.ru_key,en_key=excluded.en_key')
  await insertRows('catalogue_hotels', ['id','name_key','city','country','category','stars','distance','base_rating','rating',
    'reviews','card','details', ...(postgres ? [] : ['position'])], cards,
    `ON CONFLICT(id) DO UPDATE SET name_key=excluded.name_key, city=excluded.city, country=excluded.country, category=excluded.category, stars=excluded.stars, card=excluded.card, details=excluded.details,
       rating=excluded.rating, reviews=excluded.reviews, base_rating=excluded.base_rating`)
  await insertRows('catalogue_rooms', ['hotel','id','seq','title','price','guests','amenities','stock'], rooms,
    `ON CONFLICT(hotel,id) DO UPDATE SET seq=excluded.seq, title=excluded.title, price=excluded.price, stock=excluded.stock, guests=excluded.guests,
       amenities=excluded.amenities`)
}

// Backfill existing installations once, in bounded batches. Subsequent writes maintain
// the projection in the same PostgreSQL transaction as the source change.
async function install() {
  if (postgres) await db.prepare('SELECT pg_advisory_xact_lock(810, 0)').get()
  for (const statement of schema) await db.prepare(statement).run()
  if (postgres && await db.prepare('SELECT 1 FROM catalogue_versions WHERE version=2').get()) return
  const localReviews = postgres ? [] : await reviews.read()
  let position = 1
  async function seed(entries) {
    if (!entries.length) return
    const ids = entries.map(h => h.id)
    const keys = ids.map(() => '?').join(',')
    const patches = await db.prepare(`SELECT id,settings FROM hotel_settings WHERE id IN (${keys})`).all(...ids)
    const edits = new Map(patches.map(row => [row.id, JSON.parse(row.settings)]))
    const hotels = entries.filter(h => !edits.get(h.id)?.deleted).map(h => applySettings(h, edits.get(h.id)))
    const ratings = summarizeRatings(localReviews, hotels)
    if (postgres) {
      const rows = await db.prepare(`SELECT payload->>'hotelId' AS hotel, sum((payload->>'rating')::int) AS total,
        count(*) AS n FROM documents WHERE kind='reviews' AND payload->>'hotelId' IN (${keys})
        AND (payload->>'rating')::int BETWEEN 1 AND 5 GROUP BY 1`).all(...ids)
      for (const { hotel, total, n } of rows) {
        const base = ratings[hotel]?.rating ?? 0
        ratings[hotel] = { rating: (base + Number(total)) / (Number(n) + Number(!!base)), reviewCount: Number(n) }
      }
    }
    await writeHotels(hotels, ratings, position)
    position += hotels.length
  }
  await seed(builtInHotels)
  if (postgres) {
    let last = 0
    while (true) {
      const rows = await db.prepare('SELECT created, details FROM added_hotels WHERE created>? ORDER BY created LIMIT 100').all(last)
      if (!rows.length) break
      await seed(rows.map(row => row.details))
      last = rows.at(-1).created
    }
    await db.prepare('INSERT INTO catalogue_versions VALUES(2)').run()
  } else await seed(readHotels())
}

let installed
function ready() {
  return installed ??= atomic(install).catch(error => { installed = undefined; throw error })
}

async function saveHotel(hotel) {
  const first = postgres ? 0 : (await db.prepare('SELECT COALESCE(MAX(position),0)+1 AS n FROM catalogue_hotels').get()).n
  await db.prepare('DELETE FROM catalogue_rooms WHERE hotel=?').run(hotel.id)
  await writeHotels([hotel], { [hotel.id]: hotel }, first)
}

async function getHotel(id, withReviews = true) {
  const row = await db.prepare('SELECT details,rating,reviews,base_rating FROM catalogue_hotels WHERE id=?').get(id)
  if (row) return { ...JSON.parse(row.details), rating: withReviews ? row.rating : row.base_rating,
    reviewCount: withReviews ? row.reviews : 0, illustrative: false }
}

async function recordRating(id, score) {
  await db.prepare(`UPDATE catalogue_hotels SET rating=(rating*(reviews + CASE WHEN base_rating>0 THEN 1 ELSE 0 END)+?)
    / (reviews+1+CASE WHEN base_rating>0 THEN 1 ELSE 0 END), reviews=reviews+1 WHERE id=?`).run(score, id)
}

module.exports = { ready, getHotel, saveHotel, recordRating, bookingHotel, amenities, mask, normalize }
