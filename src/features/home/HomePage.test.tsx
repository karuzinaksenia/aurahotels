import React from 'react'
import { test, expect } from '@jest/globals'
import { screen, fireEvent } from '@testing-library/react'
import { page, hotel } from '../../../tests/ui'
import { copy } from '../../shared/hotel/catalog'
import { HomePage } from './HomePage'

test('moving from the destination to arrival keeps the trip form in place and opens dates in one click', async () => {
  page(<HomePage language="ru" labels={copy.ru} />, { '/hotels/cards': () => [hotel] })
  const destination = await screen.findByPlaceholderText('Город или страна')
  const welcome = destination.closest('.aura-welcome')
  const dialog = welcome?.querySelector('dialog')
  dialog.showModal = () => { dialog.open = true }
  expect(welcome?.getAttribute('data-interacted')).toBe('false')
  fireEvent.focus(destination)
  fireEvent.change(destination, { target: { value: 'Бора-Бора' } })
  fireEvent.blur(destination)
  expect(welcome?.getAttribute('data-interacted')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: /^Заезд,/ }))
  expect(screen.getByRole('dialog', { name: 'Даты поездки' })).toBeTruthy()
  expect((destination as HTMLInputElement).value).toBe('Бора-Бора')
})

test('carousel and continents have independent navigation', async () => {
  page(<HomePage language="ru" labels={copy.ru} />, { '/hotels/cards': () => [hotel] })
  await screen.findByRole('heading', { name: 'Европа' })
  fireEvent.click(screen.getByLabelText('Следующий континент'))
  expect(screen.getByRole('heading', { name: 'Азия' })).toBeTruthy()
  fireEvent.click(screen.getByLabelText(copy.ru.next))
  expect(screen.getByLabelText(copy.ru.slide + ' 2').getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('heading', { name: 'Азия' })).toBeTruthy()
})
