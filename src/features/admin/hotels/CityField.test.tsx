import React from 'react'
import { expect, test } from '@jest/globals'
import assert from 'node:assert/strict'
import { act, render, fireEvent } from '@testing-library/react'
import { CityField } from './CityField'

window.HTMLElement.prototype.scrollIntoView = () => {}
window.HTMLElement.prototype.getBoundingClientRect = () => new window.DOMRect(10, 20, 250, 44)

test('city is a required choice, submits a stable code and resets after saving', () => {
  const view = render(<form><CityField language="ru" /></form>)
  const form = view.container.querySelector('form')
  const trigger = view.getByRole('combobox', { name: 'Город' })
  assert.equal(trigger.getAttribute('aria-required'), 'true')
  act(() => { assert.equal(form.checkValidity(), false) })
  assert.equal(new window.FormData(form).get('city'), '')
  fireEvent.click(trigger)
  fireEvent.click(view.getByRole('option', { name: 'Тромсё, Норвегия' }))
  assert.equal(form.checkValidity(), true)
  expect([...new window.FormData(form)]).toEqual([['city','tromso']])
  view.rerender(<form><CityField language="en" /></form>)
  assert.match(trigger.textContent, /Tromsø, Norway/)
  assert.equal(new window.FormData(form).get('city'), 'tromso')
  fireEvent.reset(form)
  assert.equal(new window.FormData(form).get('city'), '')
})

test('an existing city is preselected and an unknown legacy city requires a correction', () => {
  const view = render(<form><CityField language="ru" initial="kazan" /></form>)
  assert.match(view.getByRole('combobox').textContent, /Казань, Россия/)
  view.rerender(<form><CityField key="different" language="ru" initial="bad-code" /></form>)
  assert.equal(new window.FormData(view.container.querySelector('form')).get('city'), '')
})

test('adding a city requires its name and country and resets on form reset', () => {
  const view = render(<form><CityField language="ru" /></form>)
  const form = view.container.querySelector('form')
  fireEvent.click(view.getByRole('combobox', { name: 'Город' }))
  fireEvent.click(view.getByRole('option', { name: '+ Добавить город' }))
  act(() => { expect(form.checkValidity()).toBe(false) })
  fireEvent.change(view.getByLabelText(/Название города/), { target: { value: 'Суздаль' } })
  fireEvent.click(view.getByRole('combobox', { name: 'Страна' }))
  fireEvent.click(view.getByRole('option', { name: 'Россия' }))
  expect(form.checkValidity()).toBe(true)
  expect(Object.fromEntries(new FormData(form))).toMatchObject({ city: 'new', cityRu: 'Суздаль', country: 'RU' })
  fireEvent.reset(form)
  expect(new FormData(form).has('country')).toBe(false)
})
