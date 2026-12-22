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
    '/admin/hotels': () => ({ items: [{ ...hotel, revision: 3, rooms: [{ ...hotel.rooms[0], stock: 5 }] }] }),
    '/admin/hotels/test': () => ({}),
  })
  fireEvent.change(await screen.findByLabelText(/Цена за ночь/), { target: { value: '2345' } })
  fireEvent.click(screen.getByText('Сохранить изменения'))
  await screen.findByText('Изменения сохранены')
  expect(requests.find(r => r.method === 'PUT')?.body).toMatchObject({
    city: 'kazan', revision: 3, rooms: [{ price: 2345, stock: 5 }],
  })
})

test('analytics asks for a new occupancy page only, without any booking records', async () => {
  page(<Management language="ru" section="analytics" />, {
    '/admin/analytics': () => ({ guests: 22, counts: { confirmed: 5, completed: 8, cancelled: 2 },
      popular: [{ id: 'leader', name: 'Grand Hotel', count: 13 }] }),
    '/admin/occupancy': ({ query }) => ({ date: '2026-12-22', nextCursor: query.has('cursor') ? null : '10',
      items: [{ id: 'hotel', name: query.has('cursor') ? 'Second' : 'First', occupied: 1,total: 8 }] }),
  })
  await screen.findByText('First')
  expect(screen.queryByText('Отклонена')).toBeNull()
  fireEvent.click(screen.getByText('Далее'))
  await screen.findByText('Second')
  expect(screen.queryByText('First')).toBeNull()
  expect(screen.getByText('Grand Hotel')).toBeTruthy()
  expect(requests.filter(r=>r.path==='/admin/occupancy').at(-1)?.query.get('cursor')).toBe('10')
  fireEvent.click(screen.getByText('Назад'))
  await screen.findByText('First')
  expect(requests.some(r=>r.path==='/admin/bookings')).toBe(false)
})

test('hotel removal requires confirmation and only sends its revision', async () => {
  page(<Management language="ru" section="inventory" />, {
    '/admin/hotels': () => ({ items: [{ ...hotel, revision: 6 }] }),
    '/admin/hotels/test': () => null,
  })
  fireEvent.click(await screen.findByText('Удалить отель'))
  fireEvent.click(screen.getByText('Назад'))
  expect(requests.some(r=>r.method==='DELETE')).toBe(false)
  fireEvent.click(screen.getByText('Удалить отель'))
  fireEvent.click(screen.getByText('Да, удалить'))
  await screen.findByText('Отель удалён из каталога')
  expect(requests.find(r=>r.method==='DELETE')?.body).toEqual({ revision: 6 })
})
