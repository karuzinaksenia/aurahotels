import React from 'react'
import { test, expect, jest } from '@jest/globals'
import { fireEvent, screen, waitFor, render } from '@testing-library/react'
import { hotel, page, requests } from '../../../../tests/ui'
import { Management } from './Management'
import { HotelPhotos } from './HotelPhotos'

test('staff may cancel a future booking but cannot approve, check in or check out', async () => {
  const record = { id: 'unique', status: 'confirmed', hotelName: 'Aura', email: 'a@example.org', total: 1300, actions: ['cancelled'] }
  page(<Management language="ru" section="reservations" />, {
    '/admin/bookings': () => ({ bookings: [record] }), '/admin/bookings/unique': () => null,
  })
  fireEvent.click(await screen.findByText('Отменить бронь'))
  expect(screen.queryByRole('button', { name: /Заселить|Завершить проживание|Подтвердить/ })).toBeNull()
  expect(requests.some(r => r.method === 'POST')).toBe(false)
  fireEvent.click(screen.getByText('Да'))
  await waitFor(() => expect(requests.find(r => r.method === 'POST')?.body).toEqual({ status: 'cancelled' }))
})

test('the first photo is the cover and can be changed without losing other photos', () => {
  const change = jest.fn()
  render(<HotelPhotos language="ru" photos={['a.jpg', 'b.jpg']} change={change}
    error={jest.fn()} disabled={false} setBusy={jest.fn()} />)
  fireEvent.click(screen.getByText('На обложку'))
  expect(change).toHaveBeenCalledWith(['b.jpg', 'a.jpg'])
  fireEvent.click(screen.getByLabelText('Убрать фото 2'))
  expect(change).toHaveBeenLastCalledWith(['a.jpg'])
})

test('inventory sends the city code, revision and changed nightly price', async () => {
  page(<Management language="ru" section="inventory" />, {
    '/admin/bookings': () => ({ bookings: [], stats: [] }),
    '/hotels/inventory': () => [{ ...hotel, revision: 3, rooms: [{ ...hotel.rooms[0], stock: 5 }] }],
    '/admin/hotels/test': () => ({}),
  })
  fireEvent.change(await screen.findByLabelText(/Цена за ночь/), { target: { value: '2345' } })
  fireEvent.click(screen.getByText('Сохранить изменения'))
  await screen.findByText('Изменения сохранены')
  expect(requests.find(r => r.method === 'PUT')?.body).toMatchObject({
    city: 'kazan', revision: 3, rooms: [{ price: 2345, stock: 5 }],
  })
})
