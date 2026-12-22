import React from 'react'
import { expect, test } from '@jest/globals'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { hotel, page, requests } from '../../../tests/ui'
import { BookingForm } from './BookingForm'

const stay = { checkIn: '2030-01-03', checkOut: '2030-01-05', guests: 2 }
const loyalty = { level: 'Silver' as const, discount: 5, points: 3000, completed: 3, next: 10, gift: null }
const form = <BookingForm language="ru" hotel={hotel} today="2030-01-01"
  initialValues={stay} bookingsUrl="/profile" loyalty={loyalty} />

test('birthdayBonus applies after the loyalty discount, one submission yields one confirmation', async () => {
  page(form, {
    '/availability': () => ({ test: { suite: 1 } }),
    '/accounts/bookings': ({ body }) => ({ ...body, hotelName: hotel.name, roomName: hotel.rooms[0].name, status: 'confirmed', paymentMethod: 'pay_at_property' }),
  })
  fireEvent.click(await screen.findByRole('checkbox'))
  const submit = screen.getByText('Забронировать')
  await waitFor(() => expect(submit.hasAttribute('disabled')).toBe(false))
  fireEvent.click(submit)
  await screen.findByText('Бронирование подтверждено')
  const posts = requests.filter(r => r.method === 'POST')
  expect(posts).toHaveLength(1)
  expect(posts[0].body).toMatchObject({ ...stay, hotelId: 'test', roomId: 'suite', points: 3000, total: 420 })
  expect(screen.getByText('Скачать подтверждение')).toBeTruthy()
})

test('conflict at confirmation reports lost availability without a voucher', async () => {
  page(form, {
    '/availability': () => ({ test: { suite: 1 } }),
    '/accounts/bookings': () => Response.json({ error: 'sold_out' }, { status: 409 }),
  })
  const submit = screen.getByText('Забронировать')
  await waitFor(() => expect(submit.hasAttribute('disabled')).toBe(false))
  fireEvent.click(submit)
  await screen.findByText(/Последний номер уже забрали/)
  expect(screen.queryByText('Скачать подтверждение')).toBeNull()
})
