import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { getConfigValue } from '@brojs/cli'
import type { Hotel, Language, Room } from '../aura-catalog'

type AiAgentRequest = { message: string, language: Language }
type AiAgentResponse = { reply: string, hotelIds: string[], mode: 'gigachat' }
export type Account = { id: string, name: string, email: string }
type Login = { email: string, password: string }
type AdminSession = { signedIn: boolean }
export type Ticket = {
  id: string,
  status: 'ai' | 'waiting' | 'human' | 'closed',
  updatedAt: string,
  messages: { id: string, role: 'guest' | 'ai' | 'admin', text: string, time: string }[],
}
export type ReviewInput = { id: string, rating: number, message: string, images: string[] }
export type Review = ReviewInput & { hotelId: string, createdAt: string, reply?: { text: string, createdAt: string } }
export type AdminReview = Omit<Review, 'images'> & { hotelName: string }
export type NewHotel = Pick<Hotel, 'name' | 'cityRu' | 'cityEn' | 'photo' | 'stars' | 'description' | 'type' | 'distance' | 'amenities'> & {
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

export const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: getConfigValue('aurahotels.api') || '/api' }),
  tagTypes: ['AddedHotels', 'AdminSession', 'Support', 'AdminSupport', 'Reviews', 'HotelRatings', 'AdminReviews'],
  endpoints: (builder) => ({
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
    session: builder.query<Account | null, void>({ query: () => '/accounts/session' }),
    login: builder.mutation<Account, Login>({
      query: (body) => ({ url: '/accounts/login', method: 'POST', body }),
    }),
    register: builder.mutation<Account, Login & { name: string }>({
      query: (body) => ({ url: '/accounts/register', method: 'POST', body }),
    }),
    logout: builder.mutation<null, void>({
      query: () => ({ url: '/accounts/logout', method: 'POST' }),
    }),
    addedHotels: builder.query<Hotel[], void>({
      query: () => '/hotels/added', providesTags: ['AddedHotels'],
    }),
    adminSession: builder.query<AdminSession, void>({
      query: () => '/admin/session', providesTags: ['AdminSession'],
    }),
    adminLogin: builder.mutation<AdminSession, Login>({
      query: body => ({ url: '/admin/login', method: 'POST', body }), invalidatesTags: ['AdminSession'],
    }),
    adminLogout: builder.mutation<AdminSession, void>({
      query: () => ({ url: '/admin/logout', method: 'POST' }), invalidatesTags: ['AdminSession'],
    }),
    addHotel: builder.mutation<Hotel, NewHotel>({
      query: body => ({ url: '/admin/hotels', method: 'POST', body }),
      invalidatesTags: (result, error) => result ? ['AddedHotels'] : error?.status === 401 ? ['AdminSession'] : [],
    }),
    support: builder.query<Ticket | null, void>({ query: () => '/support', providesTags: ['Support'] }),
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
    hotelReviews: builder.query<Review[], string>({
      query: id => '/hotels/' + encodeURIComponent(id) + '/reviews', providesTags: (_result, _error, id) => [{ type: 'Reviews', id }],
    }),
    hotelRatings: builder.query<Record<string, { rating: number, reviewCount: number }>, void>({
      query: () => '/hotels/ratings', providesTags: ['HotelRatings'],
    }),
    postReview: builder.mutation<Review, { hotelId: string, review: ReviewInput }>({
      query: ({ hotelId, review }) => ({ url: '/hotels/' + encodeURIComponent(hotelId) + '/reviews', method: 'POST', body: review }),
      invalidatesTags: (_result, _error, { hotelId }) => [{ type: 'Reviews', id: hotelId }, 'HotelRatings', 'AdminReviews'],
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
  useGenerateImageMutation, useSearchWithAiAgentMutation,
  useSessionQuery, useLoginMutation, useRegisterMutation, useLogoutMutation,
  useAddedHotelsQuery, useAdminSessionQuery, useAdminLoginMutation, useAdminLogoutMutation, useAddHotelMutation,
  useSupportQuery, useSendSupportMutation, useHandoffSupportMutation, useAdminSupportQuery, useReplySupportMutation, useCloseSupportMutation,
  useHotelReviewsQuery, useHotelRatingsQuery, usePostReviewMutation, useAdminReviewsQuery, useReplyReviewMutation,
} = api
