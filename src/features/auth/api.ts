import { api } from '../../app/api/baseApi'
import type { Account } from '../profile/api'

export type Login = { email: string, password: string }

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
} = api.injectEndpoints({
  endpoints: builder => ({
    login: builder.mutation<Account, Login>({
      query: (body) => ({ url: '/accounts/login', method: 'POST', body }),
    }),
    register: builder.mutation<Account, Login & { name: string }>({
      query: (body) => ({ url: '/accounts/register', method: 'POST', body }),
    }),
    logout: builder.mutation<null, void>({
      query: () => ({ url: '/accounts/logout', method: 'POST' }),
    }),
  }),
})
