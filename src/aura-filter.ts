import type { Amenity, Hotel, PropertyType } from './aura-catalog'
import countries from './aura-city-countries.json' with { type: 'json' }

export const sortOptions = ['recommended', 'cheapFirst', 'expensiveFirst', 'bestRated', 'closest'] as const
export type Sort = typeof sortOptions[number]

export type Filters = {
  minPrice?: number
  maxPrice?: number
  minRating?: number
  maxDistance?: number
  amenities: readonly Amenity[]
  types: readonly PropertyType[]
  stars: readonly number[]
  sort: Sort
}

export const initialFilters: Filters = { amenities: [], types: [], stars: [], sort: 'recommended' }
export type HotelResult = Hotel & { matchingRoomId?: string }

const compare: Partial<Record<Sort, (first: Hotel, second: Hotel) => number>> = {
  cheapFirst: (first, second) => first.price - second.price,
  expensiveFirst: (first, second) => second.price - first.price,
  bestRated: (first, second) => second.rating - first.rating,
  closest: (first, second) => (first.distance ?? Number.MAX_VALUE) - (second.distance ?? Number.MAX_VALUE),
}

export const cityCountries: Readonly<Record<string, string>> = countries

export function searchHotels(list: readonly Hotel[], filters: Filters, city = '', guests = 1) {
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
  const results = properties.flatMap<HotelResult>(hotel => {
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
