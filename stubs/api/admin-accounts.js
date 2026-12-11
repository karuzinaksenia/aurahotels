const { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto')
const { linkSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { promisify } = require('node:util')
const { z } = require('zod')

const derive = promisify(scrypt)
const directory = resolve(process.env.AURA_DATA_DIR || resolve(__dirname, '../../.aura-data'), 'admins')
const adminEmail = z.string().trim().email().max(254).transform(value => value.toLowerCase())
const adminPassword = z.string().min(12).max(128)
const credentials = z.object({ email: adminEmail, password: adminPassword })

function digest(value) {
  return createHash('sha256').update(value).digest()
}

function accountFile(email) {
  return resolve(directory, digest(email).toString('hex') + '.json')
}

function legacyAccount() {
  const parsed = credentials.safeParse({ email: process.env.AURA_ADMIN_EMAIL, password: process.env.AURA_ADMIN_PASSWORD })
  return parsed.success ? parsed.data : undefined
}

function hasAdmins() {
  if (legacyAccount()) return true
  try {
    return readdirSync(directory).some(file => /^[a-f0-9]{64}\.json$/.test(file))
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

async function addAdmin(email, password) {
  const parsed = credentials.parse({ email, password })
  const salt = randomBytes(16).toString('hex')
  const passwordHash = (await derive(parsed.password, salt, 64)).toString('hex')
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const temporary = resolve(directory, randomUUID() + '.tmp')
  writeFileSync(temporary, JSON.stringify({ salt, passwordHash }), { flag: 'wx', mode: 0o600 })
  try {
    linkSync(temporary, accountFile(parsed.email))
  } finally {
    unlinkSync(temporary)
  }
}

async function verifyAdmin(email, password) {
  let account
  try {
    account = JSON.parse(readFileSync(accountFile(email), 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const actual = await derive(password, account?.salt || 'local-aura-admin-placeholder', 64)
  const expected = account ? Buffer.from(account.passwordHash, 'hex') : Buffer.alloc(64)
  const valid = timingSafeEqual(actual, expected)
  if (account) return valid

  const legacy = legacyAccount()
  return Boolean(legacy && email === legacy.email && timingSafeEqual(digest(password), digest(legacy.password)))
}

module.exports = { adminEmail, adminPassword, credentials, hasAdmins, addAdmin, verifyAdmin }
