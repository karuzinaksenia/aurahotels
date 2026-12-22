import React from 'react'
import { test, expect, jest } from '@jest/globals'
import { fireEvent, render, screen } from '@testing-library/react'
import { StayDates } from './StayDates'

HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false }

test('manual dates reject invalid days and submit valid leap day on Enter', () => {
  const change = jest.fn()
  render(<StayDates today="2028-02-01" language="ru" labels={{ checkIn: 'Заезд', checkOut: 'Выезд' }} onChange={change} />)
  fireEvent.click(screen.getByRole('button', { name: /Заезд/ }))
  const [start, end] = screen.getAllByRole('textbox')
  fireEvent.change(start, { target: { value: '31022028' } })
  expect(screen.getByText('Готово').hasAttribute('disabled')).toBe(true)
  fireEvent.change(start, { target: { value: '29022028' } })
  fireEvent.keyDown(start, { key: 'Enter' })
  expect(document.activeElement).toBe(end)
  fireEvent.change(end, { target: { value: '01032028' } })
  fireEvent.keyDown(end, { key: 'Enter' })
  expect(change).toHaveBeenCalledWith({ checkIn: '2028-02-29', checkOut: '2028-03-01' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('selects a range, applies it, then clears both dates', () => {
  const change = jest.fn()
  render(<StayDates today="2028-02-03" language="ru" labels={{ checkIn: 'Заезд', checkOut: 'Выезд' }} onChange={change} />)
  fireEvent.click(screen.getByRole('button', { name: /Выезд/ }))
  const day = (date: string) => document.querySelector('[data-day="' + date + '"]')!
  expect(day('2028-02-01').hasAttribute('disabled')).toBe(true)
  fireEvent.click(day('2028-02-04'))
  fireEvent.click(day('2028-02-08'))
  fireEvent.click(screen.getByText('Готово'))
  expect(change).toHaveBeenCalledWith({ checkIn: '2028-02-04', checkOut: '2028-02-08' })
  fireEvent.click(screen.getByRole('button', { name: /Заезд/ }))
  fireEvent.click(screen.getByText('Сбросить'))
  expect(change).toHaveBeenLastCalledWith({ checkIn: '', checkOut: '' })
})
