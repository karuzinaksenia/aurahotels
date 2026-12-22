import React from 'react'
import { expect, test } from '@jest/globals'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { page, policy, refresh, requests } from '../../../tests/ui'
import { HotelReviews } from './HotelReviews'

test('can review only a completed booking without an earlier review', async () => {
  page(<HotelReviews language="ru" hotelId="test" accountId="u" />, {
    '/hotels/test/reviews': () => [],
    '/accounts/bookings': () => [
      { id: 'early', hotelId: 'test', status: 'confirmed' },
      { id: 'old', hotelId: 'test', status: 'completed', reviewId: 'used' },
      { id: 'valid', hotelId: 'test', status: 'completed' },
    ],
    '/accounts/hotels/test/reviews': ({ body }) => body,
  })
  fireEvent.click(await screen.findByLabelText('5 из 5'))
  fireEvent.change(screen.getByLabelText('Ваш отзыв'), { target: { value: 'Очень тихое место' } })
  fireEvent.click(screen.getByText('Опубликовать отзыв'))
  await waitFor(() => expect(requests.find(r => r.method === 'POST')?.body).toMatchObject({
    rating: 5, bookingId: 'valid', message: 'Очень тихое место',
  }))
})

test('summary sends only language, disabling AI hides the response but keeps reviews', async () => {
  page(<HotelReviews language="ru" hotelId="test" />, {
    '/hotels/test/reviews': () => [{ id: '1', rating: 5, message: 'Тихо', createdAt: '2026-01-01', images: [] }],
    '/hotels/test/reviews/summary': () => ({ count: 1, highlights: 'Гости хвалят тишину' }),
  })
  await screen.findByText('Тихо')
  fireEvent.click(await screen.findByText('Кратко с ИИ'))
  await screen.findByText('Гости хвалят тишину')
  expect(requests.find(r => r.method === 'POST')?.body).toEqual({ language: 'ru' })
  policy.aiagent = false
  await refresh()
  await waitFor(() => expect(screen.queryByText('Гости хвалят тишину')).toBeNull())
  expect(screen.getByText('Тихо')).toBeTruthy()
})
