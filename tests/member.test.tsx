import React from 'react'
import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemberPanel } from '../src/pages/profile/MemberPanel'

const { window } = new JSDOM('<!doctype html><html><body></body></html>')
Object.assign(globalThis, { window, document: window.document, FormData: window.FormData })
afterEach(cleanup)

const user = {
  id: 'guest', name: 'Ирина', email: 'guest@example.org', city: '', avatar: '', birthday: '', birthdayLocked: false,
  today: '2026-12-10', favorites: [],
  loyalty: { completed: 0, next: 3, discount: 0, points: 0, gift: null, level: 'Classic' as const },
}

test('profile editor submits form fields and announces success', async () => {
  const save = async data => { assert.deepEqual(data, { name: 'Ирина', birthday: '', city: 'Казань', avatar: '' }) }
  const screen = render(<MemberPanel language="ru" user={user} save={save} />)
  fireEvent.click(screen.getByText('Редактировать профиль'))
  fireEvent.change(screen.getByLabelText('Город'), { target: { value: 'Казань' } })
  fireEvent.click(screen.getByText('Сохранить'))
  assert.match((await screen.findByRole('status')).textContent, /Профиль сохранён/)
})

test('failed save keeps edited fields and reports an accessible error', async () => {
  const screen = render(<MemberPanel language="ru" user={user} save={async () => { throw Error('offline') }} />)
  fireEvent.click(screen.getByText('Редактировать профиль'))
  fireEvent.click(screen.getByText('Сохранить'))
  assert.match((await screen.findByRole('alert')).textContent, /Не удалось/)
  assert.ok(screen.getByLabelText('Имя'))
})

test('club and birthday controls keep the profile editor and hide disabled benefits', () => {
  const props = { language: 'ru' as const, user, save: async () => {} }
  const policy = { birthdayBonusAmount: 4600, birthdayDaysBefore: 2, birthdayDaysAfter: 0, loyaltyProgram: true, birthdayBonus: true }
  const screen = render(<MemberPanel {...props} policy={policy} />)
  assert.match(screen.getByText(/Добавьте дату рождения/).textContent, /4\s600/)
  screen.rerender(<MemberPanel {...props} policy={{ ...policy, birthdayBonus: false }} />)
  assert.equal(screen.queryByText(/Добавьте дату рождения/), null)
  assert.ok(screen.getByText('Classic'))
  screen.rerender(<MemberPanel {...props} policy={{ ...policy, loyaltyProgram: false }} />)
  assert.equal(screen.queryByText('Classic'), null)
  assert.ok(screen.getByText('Редактировать профиль'))
})
