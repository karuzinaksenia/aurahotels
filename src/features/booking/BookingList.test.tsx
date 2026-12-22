import React from 'react'
import { expect, test } from '@jest/globals'
import { fireEvent, screen } from '@testing-library/react'
import { page, requests } from '../../../tests/ui'
import { BookingList } from './BookingList'

test('cancelling requires confirmation and refreshes the booking from the account', async () => {
  let cancelled = false
  page(<BookingList language="ru" catalogUrl="/hotels" accountId="guest" today="2030-01-01" />, {
    '/accounts/bookings': () => [{
      id: 'b1', hotelName: 'Aura', checkIn: '2030-02-01', checkOut: '2030-02-03',
      total: 3600, guests: 2, cancelled, canCancel: !cancelled, status: cancelled ? 'cancelled' : 'confirmed',
    }],
    '/accounts/bookings/b1/cancel': () => { cancelled = true; return null },
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Отменить бронь' }))
  expect(cancelled).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Подтвердить отмену' }))
  await screen.findByText('Отменена')
  expect(requests.filter(req => req.method === 'POST').map(req => req.path)).toEqual(['/accounts/bookings/b1/cancel'])
  expect(screen.queryByRole('button', { name: 'Отменить бронь' })).toBeNull()
})
