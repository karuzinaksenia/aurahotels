import { test } from 'node:test'
import assert from 'node:assert/strict'
import { X509Certificate } from 'node:crypto'
import { rootCertificates } from 'node:tls'
import { tlsOptions, gigaDispatcher } from '../stubs/api/gigachat-tls.js'
import { checkModels, config, errorCode } from '../stubs/api/gigachat-client.js'

test('GigaChat uses a verified Ministry root only in its own TLS context', () => {
  const options = tlsOptions()
  assert.equal(options.rejectUnauthorized, true)
  assert.ok(options.ca.includes(rootCertificates[0]))
  const root = new X509Certificate(options.ca.at(-1))
  assert.equal(root.fingerprint256, 'D2:6D:2D:02:31:B7:C3:9F:92:CC:73:85:12:BA:54:10:35:19:E4:40:5D:68:B5:BD:70:3E:97:88:CA:8E:CF:31')
  assert.ok(root.ca && root.verify(root.publicKey))
  assert.ok(Date.parse(root.validFrom) <= Date.now() && Date.now() < Date.parse(root.validTo))
})

test('OAuth and model discovery share the dispatcher and never follow redirects', async t => {
  const old = process.env.GIGA_AUTH
  t.after(() => old === undefined ? delete process.env.GIGA_AUTH : process.env.GIGA_AUTH = old)
  process.env.GIGA_AUTH = 'Basic example'
  let calls = 0
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.dispatcher, gigaDispatcher())
    assert.equal(options.redirect, 'error')
    if (++calls === 1) {
      assert.equal(url, 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth')
      assert.equal(options.headers.Authorization, 'Basic example')
      return Response.json({ access_token: 'mock', expires_at: Date.now() + 120000 })
    }
    assert.equal(url, 'https://api.giga.chat/v1/models')
    assert.equal(options.headers.Authorization, 'Bearer mock')
    return Response.json({ data: [{ id: config.model }] })
  })
  assert.equal(await checkModels(), true)
  assert.equal(calls, 2)
})

test('provider diagnostics exclude headers, messages and response bodies', () => {
  assert.equal(errorCode(new Error('Bearer confidential')), 'REQUEST_FAILED')
  assert.equal(errorCode({ cause: { code: 'CERT_HAS_EXPIRED' } }), 'CERT_HAS_EXPIRED')
  assert.equal(errorCode({ status: 401, message: 'secret' }), 'HTTP 401')
})
