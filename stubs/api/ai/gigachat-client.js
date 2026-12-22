const { gigaDispatcher } = require('./gigachat-tls')
const { randomUUID } = require('node:crypto')

const config = {
  oauthUrl: 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth',
  chatUrl: 'https://api.giga.chat/v1/chat/completions',
  model: process.env.GIGACHAT_MODEL || 'GigaChat-2-Pro',
  scope: process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
}
const oauthTimeout = 7000
let tokenCache
let tokenRequest

function errorCode(error) {
  const code = error.cause?.code || error.code
  if (Number.isInteger(error.status)) return 'HTTP ' + error.status
  if (error.name === 'TimeoutError') return 'TIMEOUT'
  return typeof code === 'string' && /^[A-Z0-9_]{2,64}$/.test(code) ? code : 'REQUEST_FAILED'
}

async function requestJson(url, options) {
  try {
    return await fetchJson(url, options)
  } catch (error) {
    // The response body, request headers and the guest's message must stay private.
    console.warn('GigaChat', url === config.oauthUrl ? 'OAuth' : 'API', errorCode(error))
    throw error
  }
}

async function fetchJson(url, options) {
  const response = await fetch(url, {
    ...options,
    redirect: 'error',
    dispatcher: gigaDispatcher(),
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AuraHotels/1.0',
      ...options.headers,
    },
  })

  if (!response.ok) {
    await response.body?.cancel()
    throw Object.assign(new Error('GigaChat request failed'), { status: response.status })
  }

  return response.json()
}

async function obtainToken(credentials) {
  const response = await requestJson(config.oauthUrl, {
    method: 'POST',
    signal: AbortSignal.timeout(oauthTimeout),
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      RqUID: randomUUID(),
    },
    body: new URLSearchParams({ scope: config.scope }),
  })
  const expiry = Number(response.expires_at)
  const expiresAt = expiry < 1e12 ? expiry * 1000 : expiry

  if (typeof response.access_token !== 'string' || !response.access_token || !(expiresAt > Date.now())) {
    throw new Error('Invalid GigaChat token response')
  }

  tokenCache = { credentials, token: response.access_token, expiresAt }
  return tokenCache.token
}

function accessToken(credentials) {
  if (tokenCache?.credentials === credentials && tokenCache.expiresAt - 30000 > Date.now()) {
    return Promise.resolve(tokenCache.token)
  }

  if (tokenRequest?.credentials === credentials) return tokenRequest.promise

  const promise = obtainToken(credentials).finally(() => {
    if (tokenRequest?.promise === promise) tokenRequest = undefined
  })
  tokenRequest = { credentials, promise }
  return promise
}


function gigaCredentials() {
  return (process.env.GIGA_AUTH?.trim() || process.env.GIGACHAT_CREDENTIALS?.trim() || '')
    .replace(/^Basic\s+/i, '')
}

async function callGigaTool(credentials, message, { system, tool, timeout = 18000, maxTokens = 300 }) {
  const signal = AbortSignal.timeout(timeout)
  const body = JSON.stringify({
    model: config.model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: message },
    ],
    stream: false,
    temperature: 0.1,
    max_tokens: maxTokens,
    functions: [tool],
    function_call: { name: tool.name },
  })

  const complete = token => requestJson(config.chatUrl, {
    method: 'POST',
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body,
  })

  const token = await accessToken(credentials)
  try {
    return await complete(token)
  } catch (error) {
    if (error.status !== 401) throw error
    if (tokenCache?.token === token) tokenCache = undefined
    return complete(await accessToken(credentials))
  }
}

function toolArguments(response, name) {
  const result = response?.choices?.[0]?.message?.function_call
  if (result?.name !== name) return undefined
  try {
    return typeof result.arguments === 'string' ? JSON.parse(result.arguments) : result.arguments
  } catch {
    return undefined
  }
}

async function checkModels() {
  const credentials = gigaCredentials()
  if (!credentials) throw new Error('Missing credentials')
  const token = await accessToken(credentials)
  const result = await requestJson(new URL('/v1/models', config.chatUrl).href, {
    method: 'GET', signal: AbortSignal.timeout(oauthTimeout),
    headers: { Authorization: 'Bearer ' + token },
  })
  return result.data.some(item => item.id === config.model)
}

module.exports = { gigaCredentials, callGigaTool, toolArguments, checkModels, errorCode, config: Object.freeze(config) }
