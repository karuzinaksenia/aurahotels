import React from 'react'
import { expect, test } from '@jest/globals'
import { fireEvent, screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { hotel, page, policy, refresh, requests } from '../../../tests/ui'
import { copy } from '../../shared/hotel/catalog'
import { HotelPage } from './HotelPage'

test('booking and hotelReviews independently control actions, gallery remains usable', async () => {
  policy.booking = policy.hotelReviews = false
  page(<Routes><Route path="/she-wolves/hotels/:id" element={
    <HotelPage user={null} language="ru" labels={copy.ru} />} /></Routes>,
  { '/hotels/details/test': () => hotel, '/hotels/test/reviews': () => [] }, '/she-wolves/hotels/test?guests=2')
  await screen.findByText('Grand Test')
  expect(screen.queryByText('Отзывы гостей')).toBeNull()
  expect(requests.some(r => r.path.endsWith('/reviews'))).toBe(false)
  expect(screen.queryByText(copy.ru.selectRoom)).toBeNull()
  fireEvent.click(screen.getByLabelText('Следующее фото'))
  expect(screen.getByAltText('Grand Test · Фото 2 / 2').getAttribute('src')).toContain('2.jpg')
  policy.booking = true
  await refresh()
  const link = await screen.findByLabelText('Выбрать номер «Люкс»')
  expect(decodeURIComponent(link.getAttribute('href')!)).toContain('guests=2&room=suite#room-booking')
  policy.hotelReviews = true
  await refresh()
  await screen.findByText('Отзывы гостей')
})
