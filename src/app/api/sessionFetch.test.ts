/** @jest-environment node */
import assert from 'node:assert/strict'
import { afterEach, expect, test } from '@jest/globals'
import { tabSession } from './tabSession'
import { createSessionFetch } from './sessionFetch'

test('with unavailable storage the token stays in memory, scoped to this API and role, outside Redux metadata', async () => {
  const base = new URL('https://api.example/api')
  const seen = []
  Reflect.set(globalThis, 'window', { location: { origin: 'https://ift-1.brojs.ru' } })
  try {
    const transport = async request => {
      seen.push(request.headers.has('authorization'))
      if (request.url.endsWith('/login')) {
        assert.equal(request.headers.get('x-aura-session'), 'tab-if-blocked')
        return Response.json({ signedIn: true }, { headers: { 'X-Aura-Session': 'f'.repeat(64) } })
      }
      return Response.json({})
    }
    const session = createSessionFetch(base, transport)
    const login = await session.fetch(base + '/admin/login', { method: 'POST' })
    expect(await login.json()).toEqual({ signedIn: true })
    assert.equal(login.headers.has('x-aura-session'), false)
    assert.equal(session.memoryOnly('admin'), true)
    assert.equal(createSessionFetch(base, transport).memoryOnly('admin'), false)
    await session.fetch(base + '/admin/session')
    await session.fetch(base + '/accounts/session')
    await session.fetch(base + '/admin-other/session')
    await session.fetch('https://other.example/api/admin/session')
    await session.fetch(base + '/admin/logout', { method: 'POST' })
    await session.fetch(base + '/admin/session')
    assert.deepEqual(seen, [false,true,false,false,false,true,false])
    assert.equal(session.memoryOnly('admin'), false)
  } finally { delete globalThis.window }
})

afterEach(() => { delete globalThis.window })

async function tabFixture() {
  const values = new Map()
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt','decrypt'])
  Reflect.set(globalThis, 'window', {
    location: { origin: 'https://ift-1.brojs.ru' },
    sessionStorage: {
      getItem: name => values.get(name) ?? null,
      setItem: (name, value) => values.set(name, value),
      removeItem: name => values.delete(name),
    },
  })
  const base = new URL('https://api.example/api')
  const store = (api = base) => tabSession(api, async () => key)
  return { values, base, store }
}

test('reloading restores the two roles independently and signing out revokes only one', async () => {
  const { values, base, store } = await tabFixture()
  const credentials = { accounts: 'a'.repeat(64), admin: 'b'.repeat(64) }
  const api = async request => {
    const [, , scope, action] = new URL(request.url).pathname.split('/')
    const token = credentials[scope]
    if (action === 'login') return Response.json({}, { headers: { 'X-Aura-Session': token } })
    const signedIn = request.headers.get('authorization') === 'Bearer ' + token
    if (action === 'logout') assert.equal(signedIn, true)
    return Response.json({ signedIn })
  }
  const reload = () => createSessionFetch(base, api, store())
  const first = reload()
  for (const role of ['accounts','admin']) await first.fetch(base + '/' + role + '/login', { method: 'POST' })
  assert.equal(values.size, 2)
  assert.ok([...values.values()].every(value => !Object.values(credentials).some(token => value.includes(token))))
  const second = reload()
  const check = async (client, role) => (await (await client.fetch(base + '/' + role + '/session')).json()).signedIn
  assert.ok(await check(second, 'admin'))
  assert.ok(await check(second, 'accounts'))
  await second.fetch(base + '/admin/logout', { method: 'POST' })
  assert.equal(values.size, 1)
  const third = reload()
  assert.equal(await check(third, 'admin'), false)
  assert.ok(await check(third, 'accounts'))
})

test('expired or rejected sessions are discarded, temporary failures do not erase them', async () => {
  const { base, store, values } = await tabFixture()
  const token = 'a'.repeat(64)
  for (const [scope, path, status, data] of [
    ['accounts','session',200,null], ['admin','session',200,{ signedIn: false }], ['admin','reviews',401,{}],
  ] as const) {
    await store().save(scope, token)
    const reload = (status, data) => createSessionFetch(base, async () => Response.json(data, { status }), store())
    const url = base + '/' + scope + '/' + path
    await reload(503, {}).fetch(url)
    assert.equal(values.size, 1)
    await reload(status, data).fetch(url)
    assert.equal(values.size, 0)
  }
})

test('encrypted data cannot be transplanted to another role or server', async () => {
  const { store, values } = await tabFixture()
  await store().save('accounts', 'd'.repeat(64))
  const [[name, ciphertext]] = values
  values.set(name.replace('accounts','admin'), ciphertext)
  assert.equal(await store().read('admin'), undefined)
  values.set(name.replace('api.example','other.example'), ciphertext)
  assert.equal(await store(new URL('https://other.example/api')).read('accounts'), undefined)
  values.set(name, 'invalid')
  assert.equal(await store().read('accounts'), undefined)
  assert.equal(values.size, 0)
})

test('support without cookies keeps an isolated identity over polling and reload, outside Redux', async () => {
  const { base, store, values } = await tabFixture()
  const token = 'e'.repeat(64)
  const transport = async request => {
    const auth = request.headers.get('authorization')
    if (request.headers.has('x-aura-session')) {
      assert.equal(request.headers.get('x-aura-session'), 'support-if-blocked')
      assert.equal(request.url, base + '/support')
      assert.equal(request.method, 'GET')
      assert.equal(auth, null)
      return Response.json(null, { headers: { 'X-Aura-Session': token } })
    }
    const chat = request.url.startsWith(base + '/support')
    assert.equal(auth, chat ? 'Support ' + token : null)
    return Response.json({ ok: true })
  }
  const reload = () => createSessionFetch(base, transport, store())
  const first = reload()
  const start = await first.fetch(base + '/support')
  expect(start.headers.has('X-Aura-Session')).toBe(false)
  expect(await start.json()).toBeNull()
  expect(values.size).toBe(1)
  expect([...values.values()][0]).not.toContain(token)
  await first.fetch(base + '/support/messages', { method: 'POST' })
  await first.fetch(base + '/support')
  const next = reload()
  await next.fetch(base + '/support')
  await next.fetch(base + '/support/handoff', { method: 'POST' })
  await next.fetch(base + '/admin/support')
  await next.fetch(base + '/accounts/session')
  await next.fetch('https://other.example/api/support')
})
