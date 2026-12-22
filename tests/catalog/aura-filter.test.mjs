import { continents, wrapContinent } from '../../src/features/home/continents/continents.ts'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { searchHotels } from './reference-filter.mjs'
import { initialFilters } from '../../src/features/catalog/filters/filters.ts'
import { summarizeRatings } from '../../stubs/api/reviews/review-store.js'
import { sampleRooms } from '../../src/features/catalog/data/aura-sample-rooms.cjs'

const catalogue = ['base', 'eu', 'world', 'international'].flatMap(region =>
  JSON.parse(readFileSync(new URL(`../../src/features/catalog/data/aura-hotels-${region}.json`, import.meta.url), 'utf8'))
)
const hotels = catalogue.map(hotel => ({ ...hotel, rooms: sampleRooms(hotel), rating: 0 }))

function checkImage(hotel, filename) {
  const photo = readFileSync(new URL(`../../src/assets/hotels/${hotel.id}/${filename}`, import.meta.url))
  const format = filename.split('.').at(-1)
  if (format === 'jpg') assert.equal(photo.readUInt16BE(), 0xffd8, hotel.id)
  else if (format === 'webp') assert.equal(photo.toString('ascii', 8, 12), 'WEBP', hotel.id)
  else {
    assert.equal(format, 'avif', hotel.id)
    assert.equal(photo.toString('ascii', 4, 12), 'ftypavif', hotel.id)
  }
}

test('every built-in hotel has a cover and two gallery photos with valid file signatures', () => {
  for (const hotel of catalogue) {
    assert.match(hotel.photo, /^cover\./)
    assert.equal(hotel.gallery.length, 2, hotel.id)
    const files = [hotel.photo, ...hotel.gallery]
    assert.equal(new Set(files).size, 3, hotel.id)
    for (const file of files) checkImage(hotel, file)
  }
})

test('all eight travel collections contain three distinct hotels with local photos', () => {
  const collections = JSON.parse(readFileSync(new URL('../../src/features/home/trips/hotelIds.json', import.meta.url), 'utf8'))
  assert.equal(Object.keys(collections).length, 8)
  for (const [trip, ids] of Object.entries(collections)) {
    assert.equal(new Set(ids).size, 3, trip)
    const matches = hotels.filter(hotel => ids.includes(hotel.id))
    assert.equal(searchHotels(matches, initialFilters, '', 2).length, 3, trip)
    for (const hotel of matches) checkImage(hotel, hotel.photo)
  }
})

test('catalogue has at least 20 unique properties and keeps baseline scores separate from guest ratings', () => {
  assert.ok(hotels.length >= 20)
  assert.equal(new Set(hotels.map(hotel => hotel.id)).size, hotels.length)
  assert.ok(new Set(hotels.map(hotel => hotel.city)).size >= 10)
  assert.ok(catalogue.every(hotel => !Object.hasOwn(hotel, 'rating')))
  assert.ok(catalogue.every(hotel => hotel.demo ? hotel.catalogueRating == null : hotel.catalogueRating >= 1 && hotel.catalogueRating <= 5))
})

test('destination accepts city names in both languages and rejects a hotel name', () => {
  const ids = list => list.map(hotel => hotel.id)
  assert.equal(searchHotels(hotels, initialFilters, 'Ritz Paris').length, 0)
  assert.deepEqual(ids(searchHotels(hotels, initialFilters, 'London')), ids(searchHotels(hotels, initialFilters, 'Лондон')))
  assert.ok(searchHotels(hotels, initialFilters, 'paris').some(hotel => hotel.id === 'ritz-paris'))
})

test('guest capacity, maximum price and selected amenities apply together', () => {
  const selection = { ...initialFilters, maxPrice: 101000, amenities: ['pool', 'wifi'] }
  const results = searchHotels(hotels, selection, 'singapore', 4)
  assert.ok(results.some(hotel => hotel.id === 'fullerton-bay'))
  assert.ok(results.every(hotel => hotel.price <= selection.maxPrice && hotel.maxGuests >= 4
    && hotel.amenities.includes('pool') && hotel.amenities.includes('wifi')))
})

test('Bellagio has bookable categories, and the catalogue links to an eligible room', () => {
  const bellagio = hotels.find(hotel => hotel.id === 'bellagio-las-vegas')
  assert.deepEqual(bellagio.rooms.map(({ id, maxGuests }) => [id, maxGuests]), [['standard', 2], ['deluxe', 3], ['suite', 4]])
  const [match] = searchHotels([bellagio], initialFilters, '', 4)
  assert.equal(match.matchingRoomId, 'suite')
  assert.ok(match.price > bellagio.rooms[0].price)
})

test('stars, type, guest score and distance are independent criteria', () => {
  const fourStar = searchHotels(hotels, { ...initialFilters, stars: [4] })
  assert.ok(fourStar.length)
  assert.ok(fourStar.every(hotel => hotel.stars === 4))
  const ratedHotels = hotels.map(hotel => ({ ...hotel, rating: hotel.id === 'ritz-paris' ? 4.5 : 0 }))
  const results = searchHotels(ratedHotels, { ...initialFilters, types: ['hotel', 'boutique'], minRating: 4.5, maxDistance: 3 })
  assert.ok(results.length > 0)
  assert.ok(results.every(hotel => ['hotel', 'boutique'].includes(hotel.type) && hotel.rating >= 4.5 && hotel.distance <= 3))
})

test('the initial score and each published review count once in the hotel rating', () => {
  const ratings = summarizeRatings([
    { hotelId: 'ritz-paris', rating: 5 }, { hotelId: 'ritz-paris', rating: 4 },
    { hotelId: 'fullerton-bay', rating: 3 }, { hotelId: 'ritz-paris', rating: 9 },
  ], [{ id: 'ritz-paris', catalogueRating: 3 }, { id: 'ritz-london', catalogueRating: 4.9 }, { id: 'new-hotel' }])
  assert.deepEqual(ratings, {
    'ritz-paris': { rating: 4, reviewCount: 2 }, 'fullerton-bay': { rating: 3, reviewCount: 1 },
    'ritz-london': { rating: 4.9, reviewCount: 0 },
  })
  assert.equal(ratings['new-hotel'], undefined)
})

test('sorting by distance leaves the source catalogue order intact', () => {
  const order = hotels.map(hotel => hotel.id)
  const sorted = searchHotels(hotels, { ...initialFilters, sort: 'closest' }).map(hotel => hotel.distance)
  assert.deepEqual(sorted, [...sorted].sort((first, second) => first - second))
  assert.deepEqual(hotels.map(hotel => hotel.id), order)
})

test('country selection combines hotels from different cities and still applies guest count', () => {
  const results = searchHotels(hotels, initialFilters, 'country:ES')
  assert.deepEqual(new Set(results.map(hotel => hotel.city)), new Set(['madrid', 'barcelona']))
  assert.equal(searchHotels(hotels, initialFilters, 'country:ES', 50).length, 0)
})

test('one room must satisfy capacity, price and the selected room amenities', () => {
  const hotel = {
    ...hotels[0], price: 6000, maxGuests: 4, amenities: ['pool'],
    rooms: [
      { id: 'standard', price: 6000, maxGuests: 2, amenities: ['privateBathroom'] },
      { id: 'family', price: 11000, maxGuests: 4, amenities: ['kitchen'] },
    ],
  }
  const filters = { ...initialFilters, amenities: ['pool', 'kitchen'] }
  assert.equal(searchHotels([hotel], { ...filters, maxPrice: 8000 }, '', 4).length, 0)
  assert.equal(searchHotels([hotel], { ...filters, amenities: ['privateBathroom', 'kitchen'] }, '', 2).length, 0)
  const [match] = searchHotels([hotel], filters, '', 4)
  assert.equal(match.price, 11000)
  assert.equal(match.matchingRoomId, 'family')
  assert.equal(hotel.price, 6000)
})

test('all 65 properties are searchable, including the new international destinations', () => {
  assert.equal(hotels.length, 65)
  assert.equal(searchHotels(hotels, initialFilters, 'country:AU', 2).length, 5)
  assert.deepEqual(searchHotels(hotels, initialFilters, 'Найроби', 2).map(h => h.id), ['giraffe-manor'])
  assert.equal(searchHotels(hotels, { ...initialFilters, maxDistance: 1 }, 'Сидней').length, 0)
  assert.ok(searchHotels(hotels, initialFilters, 'Бора-Бора', 2)[0].matchingRoomId)
})

test('seven continents link to 21 distinct hotels available for two guests', () => {
  assert.deepEqual(continents.map(item => item.id), [
    'europe', 'asia', 'north-america', 'south-america', 'africa', 'australia', 'oceania',
  ])
  assert.equal(new Set(continents.flatMap(item => item.hotelIds)).size, 21)
  for (const { id, hotelIds } of continents) {
    assert.equal(hotelIds.length, 3, id)
    const selection = hotels.filter(hotel => hotelIds.includes(hotel.id))
    assert.equal(searchHotels(selection, initialFilters, '', 2).length, 3, id)
  }
})

test('continent navigation loops in both directions', () => {
  assert.equal(wrapContinent(-1), 6)
  assert.equal(wrapContinent(7), 0)
  assert.equal(wrapContinent(2), 2)
})

test('each continent and trip has its own JPEG in the correct collection', () => {
  const trips = JSON.parse(readFileSync(new URL('../../src/features/home/trips/hotelIds.json', import.meta.url), 'utf8'))
  const files = [
    ...continents.map(({ id }) => 'continents/' + id),
    ...Object.keys(trips).map(id => 'trips/' + id),
  ]
  for (const path of files) {
    const data = readFileSync(new URL('../../src/assets/' + path + '.jpg', import.meta.url))
    assert.equal(data.readUInt16BE(), 0xffd8, path)
  }
})
