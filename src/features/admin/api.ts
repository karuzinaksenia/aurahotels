import { api } from '../../app/api/baseApi'
import type { Login } from '../auth/api'
import type { Hotel, Room } from '../../shared/hotel/catalog'
import type { Booking, Status } from '../booking/bookingData'

export type Inventory = Pick<Hotel, 'id' | 'name' | 'city' | 'stars' | 'description' | 'price'> & {
  revision: number, rooms: Required<Room>[],
}
export type Reservation = Booking & { status: Status, name: string, email: string, actions: 'cancelled'[] }
export type Report = {
  date: string, guests: number, bookings: Reservation[],
  stats: { id: string, name: string, count: number, rooms: { id: string, stock: number, occupied: number, free: number }[] }[],
}
type AdminSession = { signedIn: boolean }
export type NewHotel = Pick<Hotel, 'name' | 'city' | 'photo' | 'gallery' | 'stars' | 'description' | 'type' | 'distance' | 'amenities'> & {
  rooms: Omit<Room, 'id'>[]
}


export const {
  useInventoryQuery,
  useReportQuery,
  useAdminCancelBookingMutation,
  useEditHotelMutation,
  useAdminSessionQuery,
  useAdminLoginMutation,
  useAdminLogoutMutation,
  useAddHotelMutation,
} = api.injectEndpoints({
  endpoints: builder => ({
    inventory: builder.query<Inventory[], void>({
      query: () => '/hotels/inventory', providesTags: ['Inventory'],
    }),
    report: builder.query<Report, void>({
      query: () => '/admin/bookings', providesTags: ['Report'], keepUnusedDataFor: 0,
    }),
    adminCancelBooking: builder.mutation<null, string>({
      query: id => ({ url: '/admin/bookings/' + id, method: 'POST', body: { status: 'cancelled' } }),
      invalidatesTags: ['Report', 'Bookings', 'Account', 'Availability'],
    }),
    editHotel: builder.mutation<unknown, Inventory>({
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
