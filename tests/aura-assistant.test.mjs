import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

const directory = mkdtempSync(join(tmpdir(), 'aura-assistant-test-'))
process.env.AURA_DATA_DIR = directory
delete process.env.GIGACHAT_CREDENTIALS
let credentialId = 0

const { default: router } = await import('../stubs/api/assistant.js')
after(() => rmSync(directory, { recursive: true, force: true }))

function requestAssistant(message) {
  return new Promise((resolve, reject) => {
    const request = { method: 'POST', url: '/assistant', body: { message, language: 'ru' } }
    const response = {
      statusCode: 200,
      set() {},
      status(code) { this.statusCode = code; return this },
      json(body) { resolve({ status: this.statusCode, body }) },
    }
    router(request, response, error => reject(error || new Error('Assistant route did not respond')))
  })
}

function mockGigaChat(t, argumentsFromModel, status = 200) {
  process.env.GIGA_AUTH = 'test-credential-' + ++credentialId
  return t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (new URL(url).pathname.endsWith('/oauth')) {
      return Response.json({ access_token: 'test-token', expires_at: Date.now() + 60000 })
    }
    assert.equal(options.headers.Authorization, 'Bearer test-token')
    assert.equal(JSON.parse(options.body).function_call.name, 'search_aura_hotels')
    return Response.json({
      choices: [{ message: { function_call: { name: 'search_aura_hotels', arguments: argumentsFromModel } } }],
    }, { status })
  })
}

test('the agent uses GigaChat tool arguments to select hotels in the catalogue', async (t) => {
  const fetchMock = mockGigaChat(t, JSON.stringify({ intent: 'search', city: 'paris', maxPrice: 160000, amenities: ['spa'] }))
  const { status, body } = await requestAssistant('Отель в Париже со спа до 160 000 рублей')
  assert.equal(status, 200)
  assert.equal(body.mode, 'gigachat')
  assert.deepEqual(body.hotelIds, ['ritz-paris'])
  assert.equal(fetchMock.mock.callCount(), 2)
})

test('invalid model output prompts for clarification', async (t) => {
  mockGigaChat(t, '{"intent":"search","minPrice":160000,"maxPrice":100}')
  const { status, body } = await requestAssistant('Посоветуй отель')
  assert.equal(status, 200)
  assert.deepEqual(body.hotelIds, [])
  assert.match(body.reply, /Подскажите/)
})

test('a provider outage returns the fallback error', async (t) => {
  mockGigaChat(t, null, 503)
  assert.deepEqual(await requestAssistant('Отель в Париже'), {
    status: 503, body: { error: 'gigachat_unavailable' },
  })
})

test('an empty request is rejected before contacting GigaChat', async (t) => {
  const fetchMock = mockGigaChat(t, null)
  assert.deepEqual(await requestAssistant('  '), { status: 400, body: { error: 'invalid_message' } })
  assert.equal(fetchMock.mock.callCount(), 0)
})
