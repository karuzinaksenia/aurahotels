import { api } from '../../__data__/api'
import type { Language } from '../../aura-catalog'

export type AgentResponse = { reply: string, hotelIds: string[], mode: 'gigachat' | 'restricted' }
type Query = { message: string, language: Language }

export const { useSearchWithAiAgentMutation } = api.injectEndpoints({
  endpoints: builder => ({
    searchWithAiAgent: builder.mutation<AgentResponse, Query>({
      query: body => ({ url: '/assistant', method: 'POST', body }),
    }),
  }),
})
