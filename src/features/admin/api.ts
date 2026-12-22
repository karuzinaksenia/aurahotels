import { api } from '../../app/api/baseApi'
import type { Login } from '../auth/api'
import type { Hotel, Room } from '../../shared/hotel/catalog'
import type { Booking, Status } from '../booking/bookingData'

type LocationInput = { newCity?: { cityRu: string, cityEn?: string, country: string } }
export type Inventory = Pick<Hotel, 'id' | 'name' | 'city' | 'cityRu' | 'cityEn' | 'country' | 'type' | 'stars' | 'description' | 'price'> & {
  revision: number, rooms: (Required<Room> & { occupied: number })[],
}
export type Reservation = Booking & { status: Status, name: string, email: string, actions: 'cancelled'[] }
type Cursor = { cursor?: string, q?: string, status?: string }
type Page<T> = { items: T[], nextCursor: string | null, date: string }
type Summary = { guests: number, counts: Record<Status, number>, popular: { id: string, name: string, count: number }[] }
type Usage = { id: string, name: string, occupied: number, total: number }
type Edit = Omit<Inventory,'rooms'> & LocationInput & { rooms: (Omit<Room,'id'> & { id?: string })[] }
type AdminSession = { signedIn: boolean }
export type NewHotel = LocationInput & Pick<Hotel, 'name' | 'city' | 'photo' | 'gallery' | 'stars' | 'description' | 'type' | 'distance' | 'amenities'> & {
  rooms: Omit<Room, 'id'>[]
}


export const {
  useInventoryQuery,
  useReportQuery,
  useAnalyticsQuery,
  useOccupancyQuery,
  useDeleteHotelMutation,
  useAdminCancelBookingMutation,
  useEditHotelMutation,
  useAdminSessionQuery,
  useAdminLoginMutation,
  useAdminLogoutMutation,
  useAddHotelMutation,
} = api.injectEndpoints({
  endpoints: builder => ({
    inventory: builder.query<Page<Inventory>, Cursor>({
      query: params => ({ url: '/admin/hotels', params }), providesTags: ['Inventory'], keepUnusedDataFor: 0,
    }),
    report: builder.query<{ bookings: Reservation[], nextCursor: string | null }, Cursor>({
      query: params => ({ url: '/admin/bookings', params }), providesTags: ['Report'], keepUnusedDataFor: 0,
    }),
    analytics: builder.query<Summary, void>({
      query: () => '/admin/analytics', providesTags: ['Report'], keepUnusedDataFor: 0,
    }),
    occupancy: builder.query<Page<Usage>, Cursor>({
      query: params => ({ url: '/admin/occupancy', params }), providesTags: ['Report'], keepUnusedDataFor: 0,
    }),
    deleteHotel: builder.mutation<null, Pick<Inventory,'id'|'revision'>>({
      query: ({ id,revision }) => ({ url: '/admin/hotels/' + encodeURIComponent(id), method: 'DELETE', body: { revision } }),
      invalidatesTags: ['Inventory','Report','Account','Availability','AdminReviews'],
    }),
    adminCancelBooking: builder.mutation<null, string>({
      query: id => ({ url: '/admin/bookings/' + id, method: 'POST', body: { status: 'cancelled' } }),
      invalidatesTags: ['Report', 'Bookings', 'Account', 'Availability'],
    }),
    editHotel: builder.mutation<unknown, Edit>({
      query: body => ({ url: '/admin/hotels/' + encodeURIComponent(body.id), method: 'PUT', body }),
      invalidatesTags: ['Inventory', 'Report', 'Availability'],
    }),
    adminSession: builder.query<AdminSession, void>({
      query: () => '/admin/session', providesTags: ['AdminSession'], keepUnusedDataFor: 0,
    }),
    adminLogin: builder.mutation<AdminSession, Login & { code?: string }>({
      query: body => ({ url: body.code ? '/admin/register' : '/admin/login', method: 'POST', body }),
    }),
    adminLogout: builder.mutation<AdminSession, void>({
      query: () => ({ url: '/admin/logout', method: 'POST' }), invalidatesTags: ['AdminSession'],
    }),
    addHotel: builder.mutation<Hotel, NewHotel>({
      query: body => ({ url: '/admin/hotels', method: 'POST', body }),
      invalidatesTags: (result, error) => result ? ['Inventory', 'Report', 'Availability'] : error?.status === 401 ? ['AdminSession'] : [],
    }),
  }),
})
