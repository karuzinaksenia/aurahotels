import React from 'react'
import { test, expect } from '@jest/globals'
import assert from 'node:assert/strict'
import { render, fireEvent } from '@testing-library/react'
import { MemberPanel } from './MemberPanel'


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

test('loyaltyProgram shows the earned tier without birthdayBonus', () => {
  const guest = { ...user, loyalty: { ...user.loyalty, level: 'Silver' as const, completed: 3, discount: 5, next: 10, birthday: null } }
  const view = render(<MemberPanel language="ru" user={guest} save={async () => {}} />)
  expect(view.getByText('Silver')).toBeTruthy()
  expect(view.getByText('Скидка 5%')).toBeTruthy()
  expect(view.queryByText(/Добавьте дату рождения/)).toBeNull()
})

test('birthdayBonus displays balance and both dates returned by the API', () => {
  const guest = { ...user, loyalty: { ...user.loyalty, points: 300000,
    birthday: { amount: 300000, before: 7, after: 7 }, gift: { from: '2026-12-01', until: '2026-12-15', year: 2026 } } }
  const view = render(<MemberPanel language="en" user={guest} save={async () => {}} />)
  expect(view.getByText('300,000')).toBeTruthy()
  expect(view.getByText(/300,000 birthday points.*1 Dec.*15 Dec/)).toBeTruthy()
})
