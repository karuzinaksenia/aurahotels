const { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto')
const { mkdirSync, readFileSync, renameSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { promisify } = require('node:util')
const { Router } = require('express')
const { z } = require('zod')

const router = Router()
const derive = promisify(scrypt)
const dataDirectory = resolve(process.env.AURA_DATA_DIR || resolve(__dirname, '../../.aura-data'))
const accountFile = resolve(dataDirectory, 'accounts.json')
const cookieName = 'auraSession'
const sessionLifetime = 12 * 60 * 60 * 1000
const sessions = new Map()
const credentials = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(8).max(128),
})
const registration = credentials.extend({ name: z.string().trim().min(2).max(80) })

function accounts() {
  try {
    return JSON.parse(readFileSync(accountFile, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

function saveAccounts(entries) {
  mkdirSync(dataDirectory, { recursive: true, mode: 0o700 })
  const temporary = accountFile + '.tmp'
  writeFileSync(temporary, JSON.stringify(entries), { mode: 0o600 })
  renameSync(temporary, accountFile)
}

function sessionId(request) {
  return request.headers.cookie?.split(';').map(value => value.trim()).find(value => value.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
}

function tokenKey(value) {
  return createHash('sha256').update(value).digest('hex')
}

function activeUser(request) {
  const token = sessionId(request)
  const session = token && sessions.get(tokenKey(token))
  return session && session.expires > Date.now() ? session.user : null
}

function beginSession(request, response, account) {
  const previous = sessionId(request)
  if (previous) sessions.delete(tokenKey(previous))
  for (const [key, session] of sessions) {
    if (session.expires <= Date.now()) sessions.delete(key)
  }
  const token = randomBytes(32).toString('hex')
  const { id, email, name } = account
  const user = { id, email, name }
  sessions.set(tokenKey(token), { user, expires: Date.now() + sessionLifetime })
  return response.cookie(cookieName, token, { httpOnly: true, sameSite: 'lax', secure: request.secure, path: '/api', maxAge: sessionLifetime }).json(user)
}

router.get('/accounts/session', (request, response) => {
  response.set('Cache-Control', 'no-store').json(activeUser(request))
})

router.post('/accounts/register', async (request, response, next) => {
  const result = registration.safeParse(request.body)
  if (!result.success) return response.status(400).json({ error: 'invalid' })
  const { email, password, name } = result.data

  try {
    const salt = randomBytes(16).toString('hex')
    const passwordHash = (await derive(password, salt, 64)).toString('hex')
    const entries = accounts()
    if (entries.some(account => account.email === email)) return response.status(409).json({ error: 'duplicate' })
    const account = { id: randomUUID(), email, name, salt, passwordHash }
    saveAccounts([...entries, account])
    return beginSession(request, response.status(201), account)
  } catch (error) {
    return next(error)
  }
})

router.post('/accounts/login', async (request, response, next) => {
  const result = credentials.safeParse(request.body)
  if (!result.success) return response.status(400).json({ error: 'invalid' })
  const { email, password } = result.data

  try {
    const account = accounts().find(entry => entry.email === email)
    const actual = await derive(password, account?.salt || 'local-aura-session-placeholder', 64)
    const expected = account ? Buffer.from(account.passwordHash, 'hex') : Buffer.alloc(64)
    if (!timingSafeEqual(actual, expected) || !account) return response.status(401).json({ error: 'wrongCredentials' })
    return beginSession(request, response, account)
  } catch (error) {
    return next(error)
  }
})

router.post('/accounts/logout', (request, response) => {
  const token = sessionId(request)
  if (token) sessions.delete(tokenKey(token))
  response.clearCookie(cookieName, { path: '/api' }).json(null)
})

module.exports = router
