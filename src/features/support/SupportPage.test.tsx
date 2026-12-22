import React from 'react'
import { test, expect } from '@jest/globals'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { page, policy, refresh, requests } from '../../../tests/ui'
import { SupportPage } from './SupportPage'

test('supportChat off does not fetch a conversation', async () => {
  policy.supportChat = policy.chatAvailable = false
  page(<SupportPage language="ru" />)
  await refresh()
  expect(screen.getByText('Чат недоступен')).toBeTruthy()
  expect(requests.some(r => r.path === '/support')).toBe(false)
})

test('sends a trimmed question and hides the conversation on deactivation', async () => {
  page(<SupportPage language="ru" />, { '/support': () => null,
    '/support/messages': () => ({ status: 'ai', messages: [{ id: '1', role: 'ai', text: 'Откройте каталог' }] }) })
  const field = await screen.findByRole('textbox')
  fireEvent.change(field, { target: { value: '  Как найти отель? ' } })
  const send = screen.getByRole('button', { name: 'Отправить' })
  await waitFor(() => expect(send.hasAttribute('disabled')).toBe(false))
  fireEvent.click(send)
  await waitFor(() => expect(requests.find(r => r.path === '/support/messages')?.body.text).toBe('Как найти отель?'))
  await screen.findByText('Откройте каталог')
  expect(requests.filter(r => r.path === '/support')).toHaveLength(1)
  policy.aiagent = policy.chatAvailable = false
  await refresh()
  await screen.findByText('Чат недоступен')
  expect(screen.queryByRole('textbox')).toBeNull()
})
