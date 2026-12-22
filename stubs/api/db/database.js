const { createHash, randomBytes } = require('node:crypto')
const { cookieOptions, crossSiteApp } = require('../platform/origin')
const digest = value => createHash('sha256').update(value).digest('hex')
if (process.env.RENDER && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required on Render. Local files are ephemeral.')
}
const { db, atomic, postgres } = process.env.DATABASE_URL ? require('./postgres') : require('./sqlite')

function sessions(role, cookie, hours) {
  const lifetime = hours * 3600000
  const options = req => cookieOptions(req, role === 'admin' ? '/admin' : '')
  const probe = cookie + 'Probe'
  function credential(req) {
    const header = req.get('Authorization')
    if (header && crossSiteApp(req)) return /^Bearer ([a-f0-9]{64})$/.exec(header)?.[1]
    return req.cookies?.[cookie]
  }
  async function revoke(req) {
    const token = credential(req)
    if (token) await db.prepare('DELETE FROM sessions WHERE hash=? AND role=?').run(digest(token), role)
  }
  return {
    // Use the very same path and cookie attributes as the actual sign-in.
    probe(req, res) {
      if (crossSiteApp(req) && !req.cookies?.[probe]) {
        res.cookie(probe, '1', { ...options(req), maxAge: lifetime })
      }
    },
    async owner(req) {
      const token = credential(req)
      if (!token) return undefined
      return (await db.prepare('SELECT owner FROM sessions WHERE hash=? AND role=? AND expires>?').get(digest(token), role, Date.now()))?.owner
    },
    async start(req, res, owner) {
      const token = randomBytes(32).toString('hex')
      const tabOnly = crossSiteApp(req) && req.get('X-Aura-Session') === 'tab-if-blocked'
        && !req.cookies?.[probe] && !req.cookies?.[cookie]
      const ttl = tabOnly ? Math.min(lifetime, 8 * 3600000) : lifetime
      await atomic(async () => {
        await revoke(req)
        await db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
        await db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest(token), role, owner, Date.now() + ttl)
      })
      if (tabOnly) {
        res.set('Access-Control-Expose-Headers', 'X-Aura-Session')
        res.set('X-Aura-Session', token)
      } else {
        res.cookie(cookie, token, { ...options(req), maxAge: ttl })
      }
    },
    async end(req, res) {
      await revoke(req)
      res.clearCookie(cookie, options(req))
    },
  }
}

module.exports = { db, digest, atomic, sessions, postgres }
