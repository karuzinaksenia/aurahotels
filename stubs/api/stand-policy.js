const { policyFor } = require('./feature-policy')
const origin = 'https://ift-1.brojs.ru'
const defaults = policyFor()

// The stand publishes JSON objects inside fireapp(...). Never execute its HTML,
// accept a caller-supplied URL, or trust bonus numbers sent by the browser.
function parseStand(html) {
  const match = html.match(/\bconfig:\s*(\{[\s\S]*?\}),\s*features:\s*(\{[\s\S]*?\})\s*\}\s*\)\s*;?\s*<\/script>/)
  if (!match) throw Error('Invalid BroJS document')
  const config = JSON.parse(match[1])
  const flags = JSON.parse(match[2])['she-wolves']
  if (!config['she-wolves.api'] || !flags) throw Error('Missing Aura configuration')
  // The archived release predates these five switches.
  if (/"she-wolves"\s*:\s*\{\s*"version"\s*:\s*"0\.3\.0"/.test(html)) {
    return policyFor({ aiagent: flags.aiConcierge })
  }
  return policyFor(flags, {
    birthdayBonusAmount: config['she-wolves.birthdayBonusAmount'],
    birthdayDaysBefore: config['she-wolves.birthdayDaysBefore'],
    birthdayDaysAfter: config['she-wolves.birthdayDaysAfter'],
  })
}

function createSource(load, clock = Date.now) {
  let policy = defaults
  let source = 'defaults'
  let refreshAt = 0
  let pending
  return async () => {
    if (clock() >= refreshAt) {
      pending ??= Promise.resolve().then(load).then(parseStand).then(next => {
        policy = next
        source = 'brojs'
        refreshAt = clock() + 30000
      }).catch(() => {
        if (source !== 'defaults') source = 'cached'
        refreshAt = clock() + 15000
      }).finally(() => { pending = undefined })
      await pending
    }
    return { policy, source }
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
  if (/^\/(admin\/)?support(\/|$)/.test(path)) return !policy.supportChat
  if (/^\/((accounts\/)?hotels\/(ratings|[^/]+\/reviews)|admin\/reviews)(\/|$)/.test(path)) return !policy.hotelReviews
  return false
}

async function applyPolicy(req, res, next) {
  const live = process.env.AURA_WEB_ORIGIN === origin && process.env.NODE_ENV === 'production'
  const settings = live ? await read() : { policy: defaults, source: 'local' }
  req.policy = settings.policy
  req.policySource = settings.source
  if (blocked(req.path.replace(/\/+$/, '').toLowerCase(), req.method, req.policy)) {
    return res.status(403).json({ error: 'feature_disabled' })
  }
  next()
}
module.exports = { applyPolicy, parseStand, createSource, blocked }
