import React from 'react'
import { test, expect, jest } from '@jest/globals'
import { render, screen, fireEvent } from '@testing-library/react'
import { copy } from '../../../shared/hotel/catalog'
import { initialFilters } from './filters'
import { PriceRange } from './PriceRange'

test('both slider thumbs and manual price inputs work in the selected currency', () => {
  const update = jest.fn()
  render(<PriceRange filters={{ ...initialFilters, minPrice: 1000, maxPrice: 5000 }}
    currency="EUR" labels={copy.ru} priceLimit={10000} update={update} />)
  const [low, high] = screen.getAllByRole('slider')
  fireEvent.keyDown(low, { key: 'ArrowRight' })
  expect(update).toHaveBeenLastCalledWith({ minPrice: 1100 })
  fireEvent.change(high, { target: { value: '40' } })
  expect(update).toHaveBeenLastCalledWith({ maxPrice: 4000 })
  const inputs = screen.getAllByRole('spinbutton')
  fireEvent.change(inputs[0], { target: { value: '12' } })
  expect(update).toHaveBeenLastCalledWith({ minPrice: 1200 })
  fireEvent.change(inputs[1], { target: { value: '60' } })
  expect(update).toHaveBeenLastCalledWith({ maxPrice: 6000 })
})
