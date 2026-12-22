const { policyFor } = require('./feature-policy')
const origin = 'https://ift-1.brojs.ru'
const defaults = policyFor({}, {}, true)
function localPolicy() {
  // The standalone server package does not include the BroJS dev config.
  if (!require('node:fs').existsSync(require('node:path').resolve(__dirname, '../../../bro.config.js'))) return policyFor()
  const { config, features } = require('../../../bro.config.js')
  return readPolicy(features.aurahotels, config, 'aurahotels')
}

// The stand publishes JSON objects inside fireapp(...). Never execute its HTML,
// accept a caller-supplied URL, or trust bonus numbers sent by the browser.
function parseStand(html) {
  const match = html.match(/\bconfig:\s*(\{[\s\S]*?\}),\s*features:\s*(\{[\s\S]*?\})\s*\}\s*\)\s*;?\s*<\/script>/)
  if (!match) throw Error('Invalid BroJS document')
  const config = JSON.parse(match[1])
  const flags = JSON.parse(match[2])['she-wolves'] ?? {}
  if (!config['she-wolves.api'] || typeof flags !== 'object' || Array.isArray(flags)) throw Error('Missing Aura configuration')
  // The archived release predates these five switches.
  if (/"she-wolves"\s*:\s*\{\s*"version"\s*:\s*"0\.3\.0"/.test(html)) {
    return policyFor({ aiagent: flags.aiagent ?? flags.aiConcierge ?? { on: false } })
  }
  return readPolicy(flags, config, 'she-wolves')
}

function readPolicy(flags, config, name) {
  return policyFor(flags, {
    birthdayBonusAmount: config[name + '.birthdayBonusAmount'],
    birthdayDaysBefore: config[name + '.birthdayDaysBefore'],
    birthdayDaysAfter: config[name + '.birthdayDaysAfter'],
  }, true)
}

function createSource(load, clock = Date.now) {
  let policy = defaults
  let source = 'defaults'
  let refreshAt = 0
  let loadedAt
  let pending
  return async (verifyAI = false) => {
    // Re-check the published switch before starting any model call, even on a warm cache.
    if (clock() >= refreshAt || (verifyAI && policy.aiagent)) {
      pending ??= Promise.resolve().then(load).then(parseStand).then(next => {
        policy = next
        source = 'brojs'
        loadedAt = clock()
        refreshAt = loadedAt + 15000
      }).catch(() => {
        if (source !== 'defaults') source = 'cached'
        policy = { ...policy, aiagent: false, chatAvailable: false }
        refreshAt = clock() + 15000
      }).finally(() => { pending = undefined })
      await pending
    }
    return { policy, source, ageMs: loadedAt === undefined ? 0 : clock() - loadedAt }
  }
}

const read = createSource(async () => {
  const response = await fetch(origin + '/she-wolves', {
    redirect: 'error', signal: AbortSignal.timeout(4500), headers: { 'Cache-Control': 'no-cache' },
  })
  if (!response.ok) throw Error('BroJS unavailable')
  return response.text()
})

function blocked(path, method, policy) {
  if (/^\/hotels\/[^/]+\/reviews\/summary$/.test(path)) return !policy.aiagent || !policy.hotelReviews
  if (path === '/assistant') return !policy.aiagent
  if (path === '/accounts/bookings' && method === 'POST') return !policy.booking
  if (/^\/support(\/|$)/.test(path)) return !policy.chatAvailable
  if (/^\/admin\/support(\/|$)/.test(path)) return !policy.supportChat
  if (/^\/((accounts\/)?hotels\/(ratings|[^/]+\/reviews)|admin\/reviews)(\/|$)/.test(path)) return !policy.hotelReviews
  return false
}

let local
async function applyPolicy(req, res, next) {
  const live = process.env.AURA_WEB_ORIGIN === origin && process.env.NODE_ENV === 'production'
  const path = req.path.replace(/\/+$/, '').toLowerCase()
  const generation = req.method === 'POST' && (path === '/assistant' || path === '/support/messages'
    || /^\/hotels\/[^/]+\/reviews\/summary$/.test(path))
  const settings = live ? await read(generation) : (local ??= { policy: localPolicy(), source: 'local' })
  req.policy = settings.policy
  req.policySource = settings.source
  req.policyAgeMs = settings.ageMs ?? 0
  if (blocked(path, req.method, req.policy)) {
    return res.status(403).json({ error: 'feature_disabled' })
  }
  next()
}
module.exports = { applyPolicy, parseStand, createSource, blocked }
