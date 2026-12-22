import { api } from '../../app/api/baseApi'
import type { Language } from '../../shared/hotel/catalog'

export type AgentResponse = { reply: string, hotelIds: string[], mode: 'gigachat' | 'restricted' }
type Query = { message: string, language: Language }

export const { useSearchWithAiAgentMutation } = api.injectEndpoints({
  endpoints: builder => ({
    searchWithAiAgent: builder.mutation<AgentResponse, Query>({
      query: body => ({ url: '/assistant', method: 'POST', body }),
    }),
  }),
})
