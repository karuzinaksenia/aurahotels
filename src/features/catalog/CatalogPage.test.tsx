import React from 'react'
import { test, expect } from '@jest/globals'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import { page, hotel, requests } from '../../../tests/ui'
import { copy } from '../../shared/hotel/catalog'
import { CatalogPage } from './CatalogPage'

const catalog = <CatalogPage language="ru" labels={copy.ru} aiEnabled={false} />

test('sends filters and cursor, replaces cards and resets the cursor after editing price', async () => {
  page(catalog, { '/hotels/search': ({ query }) => query.has('cursor')
    ? { items: [{ ...hotel, name: 'Page Two' }], nextCursor: null }
    : { items: [hotel], nextCursor: 'second' } }, '/she-wolves/hotels?guests=3&destination=kazan')
  await screen.findByText('Grand Test')
  const search = () => requests.filter(r => r.path === '/hotels/search').at(-1)!.query
  expect(Object.fromEntries(search())).toMatchObject({ limit: '12', guests: '3', destination: 'kazan' })
  fireEvent.click(screen.getByText('Далее'))
  await screen.findByText('Page Two')
  expect(search().get('cursor')).toBe('second')
  expect(screen.queryByText('Grand Test')).toBeNull()
  fireEvent.click(screen.getByText(copy.ru.filters))
  const numbers = document.querySelectorAll('.aura-filters input[type=number]')
  fireEvent.change(numbers[0], { target: { value: '800' } })
  await waitFor(() => expect(search().get('minPrice')).toBe('800'))
  expect(search().has('cursor')).toBe(false)
})

test('blocked catalogue request shows retry, never a built-in list', async () => {
  let failed = true
  page(catalog, { '/hotels/search': () => failed ? Response.json({}, { status: 503 }) : { items: [hotel] } })
  await screen.findByRole('alert')
  expect(screen.queryByRole('article')).toBeNull()
  failed = false
  fireEvent.click(screen.getByText('Повторить'))
  await screen.findByText('Grand Test')
})
