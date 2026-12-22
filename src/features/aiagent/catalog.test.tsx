import React from 'react'
import { expect, test } from '@jest/globals'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { hotel, page, policy, requests, refresh } from '../../../tests/ui'
import { useFeatures } from '../../app/config/features'
import Agent from './catalog'

function Tool() {
  return <Agent language="ru" aiEnabled={useFeatures().aiagent} hotelUrl={id => '/hotel/' + id} search="guests=3" />
}

async function ask() {
  fireEvent.click(await screen.findByRole('button', { name: 'ИИ-агент' }))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '  Казань до 5000  ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Подобрать отель' }))
}

test('asks the API for five cards by ID and closes an open panel when the switch changes', async () => {
  page(<Tool />, {
    '/assistant': () => ({ mode: 'gigachat', hotelIds: ['test'], reply: 'Нашли' }),
    '/hotels/search': () => ({ items: [hotel] }),
  })
  await ask()
  expect((await screen.findByRole('link', { name: 'Grand Test' })).getAttribute('href')).toBe('/hotel/test?guests=3')
  expect(requests.find(r => r.path === '/assistant')?.body).toEqual({ message: 'Казань до 5000', language: 'ru' })
  const search = requests.find(r => r.path === '/hotels/search')
  expect(Object.fromEntries(search!.query)).toMatchObject({ limit: '5', ids: 'test', guests: '3' })
  policy.aiagent = false
  await refresh()
  await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
  expect(screen.queryByText('Grand Test')).toBeNull()
})

test.each([403, 503])('HTTP %i never runs a fallback search', async status => {
  page(<Tool />, { '/assistant': () => Response.json({ error: 'feature_disabled' }, { status }) })
  await ask()
  await screen.findByText(status === 403 ? 'Чат недоступен' : /GigaChat сейчас недоступен/)
  expect(requests.some(r => r.path === '/hotels/search')).toBe(false)
})
