import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSessionFetch } from '../src/__data__/sessionFetch.ts'

test('tab token stays in memory, scoped to this API and role, outside Redux metadata', async () => {
  const base = new URL('https://api.example/api')
  const seen = []
  globalThis.window = { location: { origin: 'https://ift-1.brojs.ru' } }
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
    assert.deepEqual(await login.json(), { signedIn: true })
    assert.equal(login.headers.has('x-aura-session'), false)
    assert.equal(session.inTab('admin'), true)
    assert.equal(createSessionFetch(base, transport).inTab('admin'), false)
    await session.fetch(base + '/admin/session')
    await session.fetch(base + '/accounts/session')
    await session.fetch(base + '/admin-other/session')
    await session.fetch('https://other.example/api/admin/session')
    await session.fetch(base + '/admin/logout', { method: 'POST' })
    await session.fetch(base + '/admin/session')
    assert.deepEqual(seen, [false,true,false,false,false,true,false])
    assert.equal(session.inTab('admin'), false)
  } finally { delete globalThis.window }
})
