// Frozen pre-migration behaviour for comparison with the SQL implementation.
import countries from '../src/aura-city-countries.json' with { type: 'json' }
const cityCountries = countries
const compare = {
  cheapFirst: (first, second) => first.price - second.price,
  expensiveFirst: (first, second) => second.price - first.price,
  bestRated: (first, second) => second.rating - first.rating,
  closest: (first, second) => (first.distance ?? Number.MAX_VALUE) - (second.distance ?? Number.MAX_VALUE),
}

export function searchHotels(list, filters, city = '', guests = 1) {
  const {
    minPrice = 0, maxPrice = Infinity, minRating = 0, maxDistance = Infinity, amenities, types, stars, sort,
  } = filters
  const destination = city.trim().toLocaleLowerCase()
  const country = destination.startsWith('country:') ? destination.slice(8).toUpperCase() : undefined
  const properties = list.filter(hotel => (
    (!destination || (country
      ? (hotel.country ?? cityCountries[hotel.city]) === country
      : [hotel.city, hotel.cityRu, hotel.cityEn].some(name => name.toLocaleLowerCase() === destination)))
    && hotel.rating >= minRating && (maxDistance === Infinity || (hotel.distance != null && hotel.distance <= maxDistance))
    && (types.length === 0 || types.includes(hotel.type))
    && (stars.length === 0 || stars.includes(hotel.stars))
  ))
  const results = properties.flatMap(hotel => {
    const rooms = hotel.rooms ?? [{ id: undefined, price: hotel.price, maxGuests: hotel.maxGuests, amenities: [] }]
    const available = rooms.filter(room => room.maxGuests >= guests && room.price >= minPrice && room.price <= maxPrice &&
      amenities.every(amenity => hotel.amenities.includes(amenity) || room.amenities.includes(amenity)))
    if (!available.length) return []
    if (!hotel.rooms) return [hotel]
    const selected = available.reduce((lowest, room) => room.price < lowest.price ? room : lowest)
    return [{ ...hotel, price: selected.price, matchingRoomId: selected.id }]
  })
  const sorter = compare[sort]
  return sorter ? results.sort(sorter) : results
}
