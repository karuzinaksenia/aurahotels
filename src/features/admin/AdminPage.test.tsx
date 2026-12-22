import React from 'react'
import { expect, test } from '@jest/globals'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { page, requests } from '../../../tests/ui'
import { AdminPage } from './AdminPage'

test('admin session gates sections and invitation code', async () => {
  page(<AdminPage language="ru" />, { '/admin/session': () => ({ signedIn: false }) })
  fireEvent.click(await screen.findByText('Регистрация по приглашению'))
  expect(screen.getByLabelText('Код приглашения').hasAttribute('required')).toBe(true)
  expect(requests.some(r => r.path === '/admin/bookings')).toBe(false)
  fireEvent.click(screen.getByText('Вернуться ко входу'))
  expect(screen.queryByLabelText('Код приглашения')).toBeNull()
})

test('admin adds a room category, views analytics and replies to support', async () => {
  page(<AdminPage language="ru" />, {
    '/admin/session': () => ({ signedIn: true }),
    '/admin/bookings': () => ({ guests: 1, bookings: [], stats: [] }),
    '/admin/analytics': () => ({ guests: 1, counts: { confirmed: 0, completed: 0, cancelled: 0 }, popular: [] }),
    '/admin/occupancy': () => ({ date: '2026-12-22', items: [] }),
    '/admin/support': () => [{ id: 'ticket', status: 'waiting', updatedAt: '2026-01-01',
      messages: [{ id: 'one', role: 'guest', text: 'Нужна помощь' }] }],
    '/admin/support/ticket/reply': () => null,
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Добавить отель' }))
  fireEvent.click(screen.getByText('Добавить категорию номера'))
  const remove = screen.getAllByText('Убрать категорию')
  expect(remove).toHaveLength(2)
  fireEvent.click(remove[0])
  expect(screen.queryByText('Убрать категорию')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Аналитика' }))
  await screen.findByText('Всего бронирований')
  fireEvent.click(screen.getByRole('button', { name: 'Обращения' }))
  await screen.findByText('Нужна помощь')
  fireEvent.change(screen.getByLabelText('Ответ администратора'), { target: { value: ' Здравствуйте ' } })
  fireEvent.click(screen.getByText('Отправить ответ'))
  await waitFor(() => expect(requests.find(r => r.method === 'POST')?.body).toEqual({ text: 'Здравствуйте' }))
})
