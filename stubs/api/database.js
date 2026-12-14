const { createHash, randomBytes } = require('node:crypto')
const digest = value => createHash('sha256').update(value).digest('hex')
if (process.env.RENDER && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required on Render. Local files are ephemeral.')
}
const { db, atomic, postgres } = process.env.DATABASE_URL ? require('./postgres') : require('./sqlite')

function sessions(role, cookie, hours) {
  const lifetime = hours * 3600000
  const key = req => digest(req.cookies?.[cookie] || '')
  const options = req => require('./origin').cookieOptions(req, role === 'admin' ? '/admin' : '')
  async function revoke(req) {
    await db.prepare('DELETE FROM sessions WHERE hash=? AND role=?').run(key(req), role)
  }
  return {
    async owner(req) {
      if (!req.cookies?.[cookie]) return undefined
      return (await db.prepare('SELECT owner FROM sessions WHERE hash=? AND role=? AND expires>?').get(key(req), role, Date.now()))?.owner
    },
    async start(req, res, owner) {
      const token = randomBytes(32).toString('hex')
      await atomic(async () => {
        await revoke(req)
        await db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
        await db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest(token), role, owner, Date.now() + lifetime)
      })
      res.cookie(cookie, token, { ...options(req), maxAge: lifetime })
    },
    async end(req, res) {
      await revoke(req)
      res.clearCookie(cookie, options(req))
    },
  }
}

module.exports = { db, digest, atomic, sessions, postgres }
