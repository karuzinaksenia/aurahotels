import { test } from 'node:test'
import assert from 'node:assert/strict'
import cities from '../../../src/features/catalog/data/aura-cities.json' with { type: 'json' }
import { builtInHotels, applySettings } from './catalogue-source.js'
import { canonicalCity, cityCode } from './cities.js'

test('all built-in destinations have a stable code, two labels and a country', () => {
  for (const hotel of builtInHotels) {
    assert.equal(cityCode.parse(hotel.city), hotel.city)
    const place = cities[hotel.city]
    assert.equal(hotel.cityRu, place.cityRu)
    assert.equal(hotel.cityEn, place.cityEn)
    assert.match(place.country, /^[A-Z]{2}$/)
    if (hotel.country) assert.equal(hotel.country, place.country)
  }
})

test('repair legacy spelling and country by code while keeping unfamiliar destinations for manual review', () => {
  const hotel = { id: 'legacy', city: 'kazan', cityRu: 'казань', cityEn: 'kazan', country: 'XX' }
  assert.deepEqual(canonicalCity(hotel), { id: 'legacy', city: 'kazan', ...cities.kazan })
  assert.equal(canonicalCity({ city: 'tromsø', ...cities.tromso }).city, 'tromso')
  const unknown = { ...hotel, city: 'unknown', cityEn: 'Unknown' }
  assert.deepEqual(canonicalCity(unknown), unknown)
  const updated = applySettings(builtInHotels[0], { city: 'kazan', rooms: [] })
  assert.equal(updated.country, 'RU')
  assert.equal(updated.cityRu, 'Казань')
})
