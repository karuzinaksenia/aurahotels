import type { Amenity, Hotel, PropertyType } from '../../../shared/hotel/catalog'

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
export type HotelCard = Omit<Hotel, 'rooms' | 'gallery' | 'amenities' | 'rating'>
export type HotelResult = HotelCard & { matchingRoomId: string, rating: number }
export type SearchQuery = Partial<Filters> & {
  destination?: string, guests?: number, checkIn?: string, checkOut?: string,
  ids?: readonly string[], cursor?: string, limit?: number
}
export type SearchPage = { items: HotelResult[], nextCursor: string | null }
export type City = Pick<Hotel, 'city' | 'cityRu' | 'cityEn' | 'country'>
export type SearchOptions = { cities: City[], countries: string[], moreCities: boolean, priceLimit: number, distanceLimit: number }

export function searchParams(input: SearchQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined && String(value) !== '') params.set(key, String(value))
  }
  return params
}
