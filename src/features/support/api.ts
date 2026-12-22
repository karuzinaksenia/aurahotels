import { api } from '../../app/api/baseApi'
import type { Language } from '../../shared/hotel/catalog'

export type Ticket = {
  id: string,
  status: 'ai' | 'waiting' | 'human' | 'closed',
  updatedAt: string,
  messages: { id: string, role: 'guest' | 'ai' | 'admin', text: string, time: string }[],
}

export const supportApi = api.injectEndpoints({
  endpoints: builder => ({
    support: builder.query<Ticket | null, void>({ query: () => '/support', providesTags: ['Support'], keepUnusedDataFor: 0 }),
    sendSupport: builder.mutation<Ticket, { id: string, text: string, language: Language }>({
      query: body => ({ url: '/support/messages', method: 'POST', body }),
      invalidatesTags: ['AdminSupport'],
    }),
    handoffSupport: builder.mutation<Ticket, void>({
      query: () => ({ url: '/support/handoff', method: 'POST' }), invalidatesTags: ['AdminSupport'],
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
  }),
})

export const {
  useSupportQuery,
  useSendSupportMutation,
  useHandoffSupportMutation,
  useAdminSupportQuery,
  useReplySupportMutation,
  useCloseSupportMutation,
} = supportApi
