import React from 'react'
import { test, expect, jest } from '@jest/globals'
import { fireEvent, screen } from '@testing-library/react'
import { page, hotel } from '../../../tests/ui'
import { FavoriteHeart, FavoritesContext } from './FavoriteHeart'

test('signed-in favorites toggle only the selected hotel', () => {
  const toggle = jest.fn()
  page(<FavoritesContext.Provider value={{ ids: [hotel.id], toggle }}><FavoriteHeart hotel={hotel} language="ru" /></FavoritesContext.Provider>)
  const saved = screen.getByRole('button')
  expect(saved.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(saved)
  expect(toggle).toHaveBeenCalledWith(hotel.id)
})
