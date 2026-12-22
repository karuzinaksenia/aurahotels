import React from 'react'
import { test, expect } from '@jest/globals'
import { screen, fireEvent, act } from '@testing-library/react'
import { page } from '../../../tests/ui'
import { mount, unmount } from './runtime'
import { Dashboard } from '../Dashboard'

test('a second mount replaces the old view and unmount releases the container', () => {
  const target = document.createElement('div')
  act(() => mount(() => <p>Home</p>, target))
  expect(target.textContent).toBe('Home')
  act(() => mount(() => <p>Hotel</p>, target))
  expect(target.textContent).toBe('Hotel')
  act(() => unmount())
  expect(target.childNodes.length).toBe(0)
  expect(() => mount(() => null, null)).toThrow('mount element')
})

test('history routes change pages without reloading and preserve site preferences', async () => {
  page(<Dashboard pages={{
    HomePage: () => <h1>Home entry</h1>, CatalogPage: () => <h1>Catalog entry</h1>, HotelPage: () => <h1>Hotel entry</h1>,
  }} />, { '/accounts/session': () => null })
  await screen.findByText('Home entry')
  fireEvent.click(screen.getByRole('link', { name: 'Каталог' }))
  await screen.findByText('Catalog entry')
  fireEvent.change(screen.getByLabelText('Валюта'), { target: { value: 'EUR' } })
  expect(localStorage.getItem('aura-currency')).toBe('EUR')
  fireEvent.click(screen.getByLabelText('Тёмная тема'))
  expect(localStorage.getItem('aura-theme')).toBe('dark')
  fireEvent.change(screen.getByLabelText('Язык'), { target: { value: 'en' } })
  expect(screen.getByLabelText('Currency')).toBeTruthy()
})
