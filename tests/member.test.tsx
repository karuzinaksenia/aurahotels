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
