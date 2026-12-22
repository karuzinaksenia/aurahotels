require('dotenv').config()
const Router = require('./platform/async-router')
const cookieParser = require('cookie-parser')
const { db, postgres } = require('./db/database')
const { gigaCredentials } = require('./ai/gigachat-client')
const router = Router()
const requests = new Map()

router.use(require('./platform/origin').origin)
router.use(cookieParser())
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method === 'GET' || req.method === 'HEAD') return next()
  if (/^\/(accounts|admin)\/(login|register)$|^\/assistant$|^\/hotels\/[^/]+\/reviews\/summary\/?$/i.test(req.path)) {
    const now = Date.now()
    for (const [ip, data] of requests) if (data.expires <= now) requests.delete(ip)
    const limit = requests.get(req.ip) || { count: 0, expires: now + 60000 }
    requests.set(req.ip, limit)
    if (++limit.count > 40) return res.status(429).json({ error: 'too_many_attempts' })
  }
  next()
})

router.use(require('./platform/stand-policy').applyPolicy)
router.get('/features', (req, res) => res.json({ policy: req.policy, ageMs: req.policyAgeMs }))
router.get('/health', async (req, res) => {
  await db.prepare('SELECT 1 FROM guests LIMIT 1').get()
  res.json({ status: 'ok', database: postgres ? 'postgres' : 'sqlite', aiConfigured: Boolean(gigaCredentials()), policySource: req.policySource, policy: req.policy })
})
router.use(async (_req, _res, next) => {
  await require('./catalog/catalogue-index').ready()
  next()
})
router.use(require('./catalog/catalogue-search').router)
// Feature modules are part of the deployment, never selected by request data.
const { existsSync, readdirSync } = require('node:fs')
const { resolve } = require('node:path')
const featuresDir = resolve(__dirname, '../../src/features')
for (const entry of existsSync(featuresDir) ? readdirSync(featuresDir, { withFileTypes: true }) : []) {
  if (!entry.isDirectory()) continue
  const file = resolve(featuresDir, entry.name, 'server.cjs')
  if (existsSync(file)) router.use(require(file))
}
router.use(require('./profile/accounts'))
router.use(require('./admin/admin'))
router.use(require('./admin/operations'))
router.use(require('./support/support'))
router.use(require('./reviews/reviews'))
module.exports = router
