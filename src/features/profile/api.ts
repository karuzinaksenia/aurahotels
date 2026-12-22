import { api } from '../../app/api/baseApi'

export type Profile = { name: string, city: string, birthday: string, avatar: string }
export type Loyalty = {
  enabled?: boolean, birthday?: { amount: number, before: number, after: number } | null,
  level: 'Classic' | 'Silver' | 'Gold', points: number, discount: number,
  next: number | null, completed: number, gift: { from: string, until: string, year: number } | null,
}
export type Account = Profile & {
  id: string, email: string, favorites: string[], loyalty: Loyalty, today: string, birthdayLocked: boolean,
}

export const {
  useSessionQuery,
  useUpdateProfileMutation,
} = api.injectEndpoints({
  endpoints: builder => ({
    session: builder.query<Account | null, void>({
      query: () => '/accounts/session', providesTags: ['Account'], keepUnusedDataFor: 0,
    }),
    updateProfile: builder.mutation<Account, Profile>({
      query: body => ({ url: '/accounts/profile', method: 'PUT', body }), invalidatesTags: ['Account'],
    }),
  }),
})
