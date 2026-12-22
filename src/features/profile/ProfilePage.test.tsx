import React from 'react'
import { test, expect } from '@jest/globals'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { page, hotel, requests } from '../../../tests/ui'
import { ProfilePage } from './ProfilePage'

const user = {
  id: 'guest', name: 'Ирина', email: 'guest@example.org', city: '', avatar: '', birthday: '', birthdayLocked: false,
  today: '2026-12-10', favorites: ['test'],
  loyalty: { completed: 0, next: 3, discount: 0, points: 0, gift: null, level: 'Classic' as const },
}

test('profile cancels only after confirmation and loads saved hotels on demand', async () => {
  let cancelled = false
  page(<ProfilePage base="/she-wolves" language="ru" user={user} favorites={user.favorites} onSessionChange={async () => true} />, {
    '/accounts/bookings': () => [{ id: '12345678', hotelId: hotel.id, hotelName: hotel.name, total: 1800,
      checkIn: '2030-01-03', checkOut: '2030-01-04', guests: 1, cancelled, canCancel: !cancelled,
      status: cancelled ? 'cancelled' : 'confirmed' }],
    '/accounts/bookings/12345678/cancel': () => {
      cancelled = true
      return null
    },
    '/hotels/cards': () => [hotel],
  })
  fireEvent.click(await screen.findByText('Отменить бронь'))
  expect(cancelled).toBe(false)
  fireEvent.click(screen.getByText('Подтвердить отмену'))
  await screen.findByText('Отменена')
  expect(requests.some(r => r.path === '/hotels/cards')).toBe(false)
  fireEvent.click(screen.getByText('Избранное'))
  await waitFor(() => expect(screen.getByText('Grand Test').closest('a')?.href).toContain('/hotels/test'))
})
