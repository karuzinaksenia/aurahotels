import React from 'react'
import { expect, test, jest } from '@jest/globals'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { page, requests } from '../../../tests/ui'
import { LoginPage } from './LoginPage'

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

test('registration checks matching passwords before sending profile data', async () => {
  const update = jest.fn(async () => true)
  page(<LoginPage base="/she-wolves" language="ru" mode="register" onSessionChange={update} />,
    { '/accounts/register': () => ({}) })
  fill('Имя', 'Анна')
  fill('Email', 'anna@example.org')
  fill('Пароль', 'demo-password')
  fill('Повторите пароль', 'wrong-password')
  fireEvent.click(screen.getByText('Создать аккаунт'))
  expect(screen.getByText('Пароли не совпадают.')).toBeTruthy()
  expect(requests.some(r => r.method === 'POST')).toBe(false)
  fill('Повторите пароль', 'demo-password')
  fireEvent.click(screen.getByText('Создать аккаунт'))
  await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
  expect(requests.find(r => r.method === 'POST')?.body).toEqual({ name: 'Анна', email: 'anna@example.org', password: 'demo-password' })
})

test('login error preserves guest input and does not change the session', async () => {
  const update = jest.fn(async () => true)
  page(<LoginPage base="/she-wolves" language="ru" mode="login" onSessionChange={update} />,
    { '/accounts/login': () => Response.json({}, { status: 401 }) })
  fill('Email', 'test@example.org')
  fill('Пароль', 'example-password')
  fireEvent.click(screen.getByText('Войти'))
  await screen.findByText('Проверьте email и пароль.')
  expect(screen.getByDisplayValue('test@example.org')).toBeTruthy()
  expect(update).not.toHaveBeenCalled()
})
