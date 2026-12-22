const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto')
const { promisify } = require('node:util')
const { z } = require('zod')
const { atomic, db, digest } = require('../db/database')

const derive = promisify(scrypt)
const adminEmail = z.string().trim().email().max(254).transform(value => value.toLowerCase())
const adminPassword = z.string().min(12).max(128)
const credentials = z.object({ email: adminEmail, password: adminPassword })

function legacyAccount() {
  const parsed = credentials.safeParse({ email: process.env.AURA_ADMIN_EMAIL, password: process.env.AURA_ADMIN_PASSWORD })
  return parsed.success ? parsed.data : undefined
}

async function hasAdmins() {
  return !!legacyAccount() || !!await db.prepare('SELECT 1 FROM admins LIMIT 1').get()
}

async function invite(email) {
  const code = randomBytes(24).toString('hex')
  const owner = digest(adminEmail.parse(email))
  await atomic(async () => {
    await db.prepare('DELETE FROM invitations WHERE "emailHash"=? OR expires<=?').run(owner, Date.now())
    await db.prepare('INSERT INTO invitations VALUES(?,?,?)').run(digest(code), owner, Date.now() + 86400000)
  })
  return code
}

async function addAdmin(email, password, code) {
  const parsed = credentials.parse({ email, password })
  const salt = randomBytes(16).toString('hex')
  const hash = (await derive(parsed.password, salt, 64)).toString('hex')
  const owner = digest(parsed.email)
  return atomic(async () => {
    if (code !== undefined) {
      const result = await db.prepare('DELETE FROM invitations WHERE hash=? AND "emailHash"=? AND expires>?').run(digest(code), owner, Date.now())
      if (!result.changes) return false
    }
    const created = await db.prepare('INSERT INTO admins VALUES(?,?,?) ON CONFLICT DO NOTHING').run(owner, salt, hash)
    if (!created.changes) throw Object.assign(new Error('Duplicate account'), { code: 'EEXIST' })
    return true
  })
}

async function verifyAdmin(email, password) {
  const account = await db.prepare('SELECT * FROM admins WHERE "emailHash"=?').get(digest(email))
  const actual = await derive(password, account?.salt || 'local-aura-admin-placeholder', 64)
  const expected = account ? Buffer.from(account.passwordHash, 'hex') : Buffer.alloc(64)
  const valid = timingSafeEqual(actual, expected)
  if (account) return valid
  const legacy = legacyAccount()
  return Boolean(legacy && email === legacy.email && timingSafeEqual(Buffer.from(digest(password)), Buffer.from(digest(legacy.password))))
}

module.exports = { adminEmail, adminPassword, credentials, hasAdmins, addAdmin, verifyAdmin, invite }
