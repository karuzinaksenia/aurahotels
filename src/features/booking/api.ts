import { api } from '../../app/api/baseApi'
import type { Language } from '../../shared/hotel/catalog'
import type { Booking, Stay } from './bookingData'

type NewBooking = Stay & { language: Language, id: string, hotelId: string, roomId: string, points: number, total: number }

export const {
  useAvailabilityQuery,
  useBookingsQuery,
  useBookMutation,
  useCancelMutation,
} = api.injectEndpoints({
  endpoints: builder => ({
    availability: builder.query<Record<string, Record<string, number>>, Pick<Stay, 'checkIn' | 'checkOut'> & { hotelId: string }>({
      query: params => ({ url: '/availability', params }), providesTags: ['Availability'],
    }),
    bookings: builder.query<Booking[], string>({
      query: () => '/accounts/bookings', providesTags: ['Bookings'], keepUnusedDataFor: 0,
    }),
    book: builder.mutation<Booking, NewBooking>({
      query: body => ({ url: '/accounts/bookings', method: 'POST', body }), invalidatesTags: ['Account', 'Bookings', 'Report', 'Availability', 'Inventory'],
    }),
    cancel: builder.mutation<null, string>({
      query: id => ({ url: '/accounts/bookings/' + encodeURIComponent(id) + '/cancel', method: 'POST' }),
      invalidatesTags: ['Account', 'Bookings', 'Report', 'Availability', 'Inventory'],
    }),
  }),
})
