import type { FeaturePolicy } from '../../stubs/api/feature-policy'
import { searchParams } from '../aura-filter'
import type { City, HotelCard, SearchPage, SearchQuery, SearchOptions } from '../aura-filter'
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { Hotel, Language, Room } from '../aura-catalog'
import type { Booking, Stay, Status } from '../aura-booking-data'
import { getAuraConfig, initialFeatures } from './brojs'
import { createSessionFetch } from './sessionFetch'

type AiAgentRequest = { message: string, language: Language }
type AiAgentResponse = { reply: string, hotelIds: string[], mode: 'gigachat' }
export type Profile = { name: string, city: string, birthday: string, avatar: string }
export type Loyalty = {
  enabled?: boolean, birthday?: { amount: number, before: number, after: number } | null,
  level: 'Classic' | 'Silver' | 'Gold', points: number, discount: number,
  next: number | null, completed: number, gift: { from: string, until: string, year: number } | null,
}
export type Account = Profile & {
  id: string, email: string, favorites: string[], loyalty: Loyalty, today: string, birthdayLocked: boolean,
}
export type Inventory = Pick<Hotel, 'id' | 'name' | 'stars' | 'description' | 'price'> & {
  revision: number, rooms: Required<Room>[],
}
export type Reservation = Booking & { status: Status, name: string, email: string, actions: Status[] }
export type Report = {
  date: string, guests: number, bookings: Reservation[],
  stats: { id: string, name: string, count: number, rooms: { id: string, stock: number, occupied: number, free: number }[] }[],
}
type NewBooking = Stay & { id: string, hotelId: string, roomId: string, points: number, total: number }
type Login = { email: string, password: string }
type AdminSession = { signedIn: boolean }
export type Ticket = {
  id: string,
  status: 'ai' | 'waiting' | 'human' | 'closed',
  updatedAt: string,
  messages: { id: string, role: 'guest' | 'ai' | 'admin', text: string, time: string }[],
}
type ReviewSummary = { count: number, highlights: string, considerations: string }
export type ReviewInput = { id: string, rating: number, message: string, images: string[] }
export type Review = ReviewInput & { hotelId: string, createdAt: string, reply?: { text: string, createdAt: string } }
export type AdminReview = Omit<Review, 'images'> & { hotelName: string }
export type NewHotel = Pick<Hotel, 'name' | 'cityRu' | 'cityEn' | 'photo' | 'gallery' | 'stars' | 'description' | 'type' | 'distance' | 'amenities'> & {
  country: string
  rooms: Omit<Room, 'id'>[]
}

interface GenerateImageResponse {
  uuid: string
}

interface GenerateImageRequest {
  imagePrompt: string
  imagesStyle: string
}

export function isDisabled(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 403
    && 'data' in error && typeof error.data === 'object' && error.data !== null
    && 'error' in error.data && error.data.error === 'feature_disabled'
}

const apiBase = getAuraConfig('api') || '/api'
const apiOrigin = new URL(apiBase, window.location.origin).origin
const localPhotos = require.context('../assets/hotels', true, /\.(?:jpg|webp|avif)$/)
function photoUrl(id: string, path: string) {
  if (path.startsWith('/')) return apiOrigin + path
  if (path.startsWith('https://')) return path
  return localPhotos('./' + id + '/' + path) as string
}
function cover<T extends HotelCard>(hotel: T) {
  return { ...hotel, photo: photoUrl(hotel.id, hotel.photo) }
}
export const sessions = createSessionFetch(new URL(apiBase, window.location.origin))
export const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: apiBase, fetchFn: sessions.fetch, credentials: 'include', timeout: apiOrigin === window.location.origin ? 30000 : 100000 }),
  tagTypes: ['Policy', 'Inventory', 'Availability', 'Report', 'Account', 'Bookings', 'AdminSession', 'Support', 'AdminSupport', 'Reviews', 'HotelRatings', 'AdminReviews'],
  endpoints: (builder) => ({
    features: builder.query<FeaturePolicy, void>({
      query: () => '/features', providesTags: ['Policy'], keepUnusedDataFor: 0,
      transformResponse: ({ policy, ageMs }: { policy: FeaturePolicy, ageMs: number }) => {
        // A server snapshot older than this document must not reopen a disabled feature.
        if (ageMs <= performance.now()) return policy
        const safe = { ...policy }
        for (const key of ['aiagent', 'supportChat', 'chatAvailable', 'booking', 'hotelReviews', 'loyaltyProgram', 'birthdayBonus'] as const) {
          safe[key] = policy[key] && initialFeatures[key]
        }
        return safe
      },
    }),
    generateImage: builder.mutation<GenerateImageResponse, GenerateImageRequest>({
      query: (body) => ({
        url: '/generate-image',
        method: 'POST',
        body,
      }),
    }),
    searchWithAiAgent: builder.mutation<AiAgentResponse, AiAgentRequest>({
      query: (body) => ({ url: '/assistant', method: 'POST', body }),
    }),
    session: builder.query<Account | null, void>({
      query: () => '/accounts/session', providesTags: ['Account'], keepUnusedDataFor: 0,
    }),
    updateProfile: builder.mutation<Account, Profile>({
      query: body => ({ url: '/accounts/profile', method: 'PUT', body }), invalidatesTags: ['Account'],
    }),
    importFavorites: builder.mutation<null, { owner: string, ids: string[] }>({
      query: body => ({ url: '/accounts/favorites/import', method: 'POST', body }), invalidatesTags: ['Account'],
    }),
    setFavorite: builder.mutation<null, { hotel: string, saved: boolean }>({
      query: ({ hotel, saved }) => ({ url: '/accounts/favorites/' + encodeURIComponent(hotel), method: 'PUT', body: { saved } }),
      invalidatesTags: ['Account'],
    }),
    inventory: builder.query<Inventory[], void>({
      query: () => '/hotels/inventory', providesTags: ['Inventory'],
    }),
    availability: builder.query<Record<string, Record<string, number>>, Pick<Stay, 'checkIn' | 'checkOut'> & { hotelId: string }>({
      query: params => ({ url: '/availability', params }), providesTags: ['Availability'],
    }),
    report: builder.query<Report, void>({
      query: () => '/admin/bookings', providesTags: ['Report'], keepUnusedDataFor: 0,
    }),
    transition: builder.mutation<null, { id: string, status: Status }>({
      query: ({ id, status }) => ({ url: '/admin/bookings/' + id, method: 'POST', body: { status } }),
      invalidatesTags: ['Report', 'Bookings', 'Account', 'Availability'],
    }),
    editHotel: builder.mutation<unknown, Inventory>({
      query: body => ({ url: '/admin/hotels/' + encodeURIComponent(body.id), method: 'PUT', body }),
      invalidatesTags: ['Inventory', 'Report', 'Availability'],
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
    login: builder.mutation<Account, Login>({
      query: (body) => ({ url: '/accounts/login', method: 'POST', body }),
    }),
    register: builder.mutation<Account, Login & { name: string }>({
      query: (body) => ({ url: '/accounts/register', method: 'POST', body }),
    }),
    logout: builder.mutation<null, void>({
      query: () => ({ url: '/accounts/logout', method: 'POST' }),
    }),
    searchHotels: builder.query<SearchPage, SearchQuery>({
      query: request => '/hotels/search?' + searchParams(request),
      transformResponse: (page: SearchPage) => ({ ...page, items: page.items.map(cover) }),
      providesTags: ['Inventory', 'Availability', 'HotelRatings'], keepUnusedDataFor: 15,
    }),
    cities: builder.query<City[], string>({
      query: prefix => '/hotels/cities?prefix=' + encodeURIComponent(prefix), keepUnusedDataFor: 15,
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
    support: builder.query<Ticket | null, void>({ query: () => '/support', providesTags: ['Support'], keepUnusedDataFor: 0 }),
    sendSupport: builder.mutation<Ticket, { id: string, text: string, language: Language }>({
      query: body => ({ url: '/support/messages', method: 'POST', body }),
      invalidatesTags: ['Support', 'AdminSupport'],
    }),
    handoffSupport: builder.mutation<Ticket, void>({
      query: () => ({ url: '/support/handoff', method: 'POST' }), invalidatesTags: ['Support', 'AdminSupport'],
    }),
    adminSupport: builder.query<Ticket[], void>({
      query: () => '/admin/support', providesTags: ['AdminSupport'], keepUnusedDataFor: 0,
    }),
    replySupport: builder.mutation<Ticket, { id: string, text: string }>({
      query: ({ id, text }) => ({ url: '/admin/support/' + id + '/reply', method: 'POST', body: { text } }),
      invalidatesTags: ['Support', 'AdminSupport'],
    }),
    closeSupport: builder.mutation<Ticket, string>({
      query: id => ({ url: '/admin/support/' + id + '/close', method: 'POST' }), invalidatesTags: ['Support', 'AdminSupport'],
    }),
    summarizeReviews: builder.mutation<ReviewSummary, { hotelId: string, language: Language }>({
      query: ({ hotelId, language }) => ({
        url: '/hotels/' + encodeURIComponent(hotelId) + '/reviews/summary', method: 'POST', body: { language },
      }),
    }),
    hotelReviews: builder.query<Review[], string>({
      query: id => '/hotels/' + encodeURIComponent(id) + '/reviews', providesTags: (_result, _error, id) => [{ type: 'Reviews', id }],
    }),
    postReview: builder.mutation<Review, { hotelId: string, bookingId: string, review: ReviewInput }>({
      query: ({ hotelId, review, bookingId }) => ({ url: '/accounts/hotels/' + encodeURIComponent(hotelId) + '/reviews', method: 'POST', body: { ...review, bookingId } }),
      invalidatesTags: (_result, _error, { hotelId }) => [{ type: 'Reviews', id: hotelId }, 'HotelRatings', 'AdminReviews', 'Bookings'],
    }),
    adminReviews: builder.query<AdminReview[], void>({
      query: () => '/admin/reviews', providesTags: ['AdminReviews'], keepUnusedDataFor: 0,
    }),
    replyReview: builder.mutation<Review, { hotelId: string, id: string, text: string }>({
      query: ({ hotelId, id, text }) => ({ url: '/admin/reviews/' + encodeURIComponent(hotelId) + '/' + encodeURIComponent(id) + '/reply', method: 'POST', body: { text } }),
      invalidatesTags: (_result, _error, { hotelId }) => [{ type: 'Reviews', id: hotelId }, 'AdminReviews'],
    }),
  }),
})

export const {
  useFeaturesQuery, useInventoryQuery, useAvailabilityQuery, useReportQuery, useTransitionMutation, useEditHotelMutation,
  useGenerateImageMutation, useSearchWithAiAgentMutation,
  useUpdateProfileMutation, useSetFavoriteMutation, useImportFavoritesMutation, useBookingsQuery, useBookMutation, useCancelMutation,
  useSessionQuery, useLoginMutation, useRegisterMutation, useLogoutMutation,
  useCitiesQuery, useSearchHotelsQuery, useSearchOptionsQuery, useHotelCardsQuery, useHotelDetailsQuery,
  useAdminSessionQuery, useAdminLoginMutation, useAdminLogoutMutation, useAddHotelMutation,
  useSupportQuery, useSendSupportMutation, useHandoffSupportMutation, useAdminSupportQuery, useReplySupportMutation, useCloseSupportMutation,
  useSummarizeReviewsMutation, useHotelReviewsQuery, usePostReviewMutation, useAdminReviewsQuery, useReplyReviewMutation,
} = api
