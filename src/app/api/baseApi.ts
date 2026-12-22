import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { FeaturePolicy } from '../../../stubs/api/platform/feature-policy'
import { getAuraConfig, initialFeatures } from '../config/brojs'
import { createSessionFetch } from './sessionFetch'

export function isDisabled(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 403
    && 'data' in error && typeof error.data === 'object' && error.data !== null
    && 'error' in error.data && error.data.error === 'feature_disabled'
}

const apiBase = getAuraConfig('api') || '/api'
export const apiOrigin = new URL(apiBase, window.location.origin).origin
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
  }),
})

export const { useFeaturesQuery } = api
