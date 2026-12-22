import React from 'react'
import { afterEach, expect } from '@jest/globals'
import { act, cleanup, render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { store } from '../src/app/api/store'
import { api } from '../src/app/api/baseApi'
import { FeatureProvider } from '../src/app/config/features'
import { initialFeatures } from '../src/app/config/brojs'

export const hotel = {
  id: 'test', name: 'Grand Test', illustrative: false, type: 'hotel' as const, description: { ru: 'У моря', en: 'Waterfront' },
  cityRu: 'Казань', cityEn: 'Kazan', city: 'kazan', country: 'RU', stars: 4, amenities: [], rating: 4, maxGuests: 2,
  photo: '/cover.jpg', gallery: ['/2.jpg'], price: 1800, matchingRoomId: 'suite',
  rooms: [{ id: 'suite', name: { ru: 'Люкс', en: 'Suite' }, price: 1800, maxGuests: 2, amenities: [] }],
}
export const policy = { ...initialFeatures }
export const requests: { path: string, method: string, query: URLSearchParams, body?: any }[] = []
export type Handler = (req: typeof requests[number]) => unknown
const unexpected: string[] = []
export function page(element: React.ReactNode, handlers: Record<string, Handler> = {}, url = '/she-wolves') {
  Object.assign(window, { serve: async (req: Request) => {
    const target = new URL(req.url)
    const path = target.pathname.replace(/^\/api/, '')
    const item = { path, method: req.method, query: target.searchParams, body: req.body ? await req.json() : undefined }
    requests.push(item)
    const handler = handlers[path]
    const data = handler ? await handler(item) : path === '/features' ? { policy, ageMs: 0 }
      : path === '/hotels/options' ? { cities: [], countries: [], priceLimit: 500000, distanceLimit: 20 }
        : path.startsWith('/hotels/cities') ? [] : undefined
    if (data === undefined) unexpected.push(path)
    return data instanceof Response ? data : Response.json(data ?? null)
  } })
  return render(<Provider store={store}><MemoryRouter initialEntries={[url]}
    future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <FeatureProvider>{element}</FeatureProvider>
  </MemoryRouter></Provider>)
}
export async function refresh() {
  await act(async () => {
    await store.dispatch(api.endpoints.features.initiate(undefined, { forceRefetch: true, subscribe: false }))
  })
}
afterEach(() => {
  cleanup()
  store.dispatch(api.util.resetApiState())
  Object.assign(policy, initialFeatures)
  requests.length = 0
  expect(unexpected.splice(0)).toEqual([])
})
