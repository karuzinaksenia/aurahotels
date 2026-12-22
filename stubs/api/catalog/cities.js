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
