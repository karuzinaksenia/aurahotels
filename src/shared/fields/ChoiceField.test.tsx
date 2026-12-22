import React from 'react'
import { test } from '@jest/globals'
import assert from 'node:assert/strict'
import { render, fireEvent } from '@testing-library/react'
import { ChoiceField } from './ChoiceField'

window.HTMLElement.prototype.scrollIntoView = () => {}
window.HTMLElement.prototype.getBoundingClientRect = () => new window.DOMRect(10, 20, 250, 44)

const options = [{ label: 'Отели', value: 'hotel' }, { label: 'Апартаменты', value: 'apartments' }]

test('selection opens inside the theme, submits the chosen value and resets with the form', () => {
  const view = render(<div className="aura"><form>
    <ChoiceField name="type" label="Тип" options={options} />
  </form></div>)
  const trigger = view.getByRole('combobox', { name: 'Тип' })
  const form = view.container.querySelector('form')
  fireEvent.click(trigger)
  assert.ok(view.getByRole('listbox').closest('.aura'))
  fireEvent.click(view.getByRole('option', { name: 'Апартаменты' }))
  assert.equal(new window.FormData(form).get('type'), 'apartments')
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  fireEvent.reset(form)
  assert.equal(new window.FormData(form).get('type'), 'hotel')
})

test('Escape dismisses without changing the selection, Enter commits the highlighted option', () => {
  const changes = []
  const view = render(<ChoiceField label="Тип" options={options} onChange={value => changes.push(value)} />)
  const trigger = view.getByRole('combobox')
  fireEvent.keyDown(trigger, { key: 'End' })
  fireEvent.keyDown(trigger, { key: 'Escape' })
  assert.equal(view.queryByRole('listbox'), null)
  assert.deepEqual(changes, [])
  fireEvent.keyDown(trigger, { key: 'А' })
  fireEvent.keyDown(trigger, { key: 'Enter' })
  assert.deepEqual(changes, ['apartments'])
})
