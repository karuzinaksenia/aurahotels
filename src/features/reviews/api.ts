import { api } from '../../app/api/baseApi'
import type { Language } from '../../shared/hotel/catalog'

type ReviewSummary = { count: number, highlights: string, considerations: string }
export type ReviewInput = { id: string, rating: number, message: string, images: string[] }
export type Review = ReviewInput & { hotelId: string, createdAt: string, reply?: { text: string, createdAt: string } }
export type AdminReview = Omit<Review, 'images'> & { hotelName: string }

export const {
  useSummarizeReviewsMutation,
  useHotelReviewsQuery,
  usePostReviewMutation,
  useAdminReviewsQuery,
  useReplyReviewMutation,
} = api.injectEndpoints({
  endpoints: builder => ({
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
