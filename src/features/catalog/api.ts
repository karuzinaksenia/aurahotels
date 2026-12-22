import { api, apiOrigin } from '../../app/api/baseApi'
import type { Hotel } from '../../shared/hotel/catalog'
import { searchParams } from './filters/filters'
import type { City, HotelCard, SearchPage, SearchQuery, SearchOptions } from './filters/filters'

const localPhotos = require.context('../../assets/hotels', true, /\.(?:jpg|webp|avif)$/)
function photoUrl(id: string, path: string) {
  if (path.startsWith('/')) return apiOrigin + path
  if (path.startsWith('https://')) return path
  return localPhotos('./' + id + '/' + path) as string
}
function cover<T extends HotelCard>(hotel: T) {
  return { ...hotel, photo: photoUrl(hotel.id, hotel.photo) }
}

export const {
  useSearchHotelsQuery,
  useCitiesQuery,
  useSearchOptionsQuery,
  useHotelCardsQuery,
  useHotelDetailsQuery,
} = api.injectEndpoints({
  endpoints: builder => ({
    searchHotels: builder.query<SearchPage, SearchQuery>({
      query: request => '/hotels/search?' + searchParams(request),
      transformResponse: (page: SearchPage) => ({ ...page, items: page.items.map(cover) }),
      providesTags: ['Inventory', 'Availability', 'HotelRatings'], keepUnusedDataFor: 15,
    }),
    cities: builder.query<City[], string>({
      query: prefix => '/hotels/cities?prefix=' + encodeURIComponent(prefix), providesTags: ['Inventory'], keepUnusedDataFor: 15,
    }),
    searchOptions: builder.query<SearchOptions, void>({
      query: () => '/hotels/options', providesTags: ['Inventory'],
    }),
    hotelCards: builder.query<HotelCard[], readonly string[]>({
      query: ids => '/hotels/cards?ids=' + encodeURIComponent(ids.join(',')),
      transformResponse: (cards: HotelCard[]) => cards.map(cover), providesTags: ['Inventory'],
    }),
    hotelDetails: builder.query<Hotel, string>({
      query: id => '/hotels/details/' + encodeURIComponent(id),
      transformResponse: (hotel: Hotel) => ({
        ...cover(hotel), gallery: hotel.gallery?.map(photo => photoUrl(hotel.id, photo)),
      }),
      providesTags: ['Inventory', 'HotelRatings'],
    }),
  }),
})
