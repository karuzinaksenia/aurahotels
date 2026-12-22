const cities = require('../../../src/features/catalog/data/aura-cities.json')
const { z } = require('zod')

const cityCode = z.enum(Object.keys(cities))
const clean = value => typeof value === 'string' ? value.trim().toLowerCase().replace(/ё/g, 'е') : ''
const byName = new Map(Object.entries(cities).map(([code, place]) => [clean(place.cityEn), code]))

// Before 0.9.0 the form sent three independent strings and derived a slug from cityEn.
function legacyCode(place) {
  const code = byName.get(clean(place.cityEn))
  if (code && clean(place.cityRu) === clean(cities[code].cityRu) &&
    clean(place.country) === clean(cities[code].country)) return code
}

function canonicalCity(place) {
  const key = clean(place.city)
  const city = Object.hasOwn(cities, key) ? key : legacyCode(place)
  // Never guess a location for an unrecognised old record. An admin can correct it.
  return city ? { ...place, city, ...cities[city] } : place
}

module.exports = { cityCode, legacyCode, canonicalCity }

const { createHash } = require('node:crypto')
const countries = require('../../../src/features/catalog/data/aura-countries.json')
const cityName = z.string().trim().min(1).max(90).regex(/\p{L}/u)
  .regex(/^[\p{L}\p{M}\p{N} .’'(),·\-‐–]+$/u).transform(v => v.normalize('NFC').replace(/ +/g, ' '))
const custom = z.object({ cityRu: cityName, cityEn: cityName.optional(), country: z.enum(countries) })

// Reuse a known code. For new places, country and normalized name identify the city.
async function resolveCity(code, input) {
  if (cityCode.safeParse(code).success) return { city: code, ...cities[code] }
  const { db } = require('../db/database')
  const fields = 'city,ru AS "cityRu",en AS "cityEn",country'
  if (typeof code !== 'string') return
  if (/^custom-[a-f0-9]{32}$/.test(code)) {
    return db.prepare('SELECT ' + fields + ' FROM catalogue_cities WHERE city=?').get(code)
  }
  if (code !== 'new') return
  const place = custom.safeParse(input).data
  if (!place) return
  const { cityRu, cityEn = cityRu, country } = place
  const normalized = clean(cityRu)
  const existing = await db.prepare(`SELECT ${fields} FROM catalogue_cities
    WHERE country=? AND (ru_key=? OR en_key=? OR en_key=?) ORDER BY city LIMIT 1`).get(country, normalized, normalized, clean(cityEn))
  if (existing) return existing
  const key = createHash('sha256').update(country + ':' + normalized).digest('hex').slice(0,32)
  return { city: 'custom-' + key, cityRu, cityEn, country }
}
module.exports.resolveCity = resolveCity
