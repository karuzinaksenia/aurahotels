import React from 'react'
import { test, expect } from '@jest/globals'
import { screen, waitFor } from '@testing-library/react'
import { page, policy, refresh } from '../../../../tests/ui'
import { FaqPage } from './FaqPage'

test('FAQ stays available with disabled booking, reviews and chat', async () => {
  page(<FaqPage language="ru" chatUrl="/chat" />)
  await screen.findByText('Чат с поддержкой')
  policy.chatAvailable = policy.booking = policy.hotelReviews = false
  await refresh()
  await waitFor(() => expect(screen.queryByText('Как забронировать отель?')).toBeNull())
  expect(screen.getByText('Чат недоступен')).toBeTruthy()
  expect(screen.getByText('Где посмотреть свои бронирования?')).toBeTruthy()
  expect(screen.queryByText(/Как оставить отзыв/)).toBeNull()
})
