// Prefer a same-origin reverse proxy. HTTPS deployments on another origin must explicitly opt in.
function origin(req, res, next) {
  const source = req.get('Origin')
  res.vary('Origin')
  if (source && source === process.env.AURA_WEB_ORIGIN && source.startsWith('https://')) {
    res.set({
      'Access-Control-Allow-Origin': source,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Aura-Session',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    })
    if (req.method === 'OPTIONS') return res.sendStatus(204)
  } else if (source && source !== 'https://' + req.get('host') && source !== 'http://' + req.get('host')) {
    return res.status(403).json({ error: 'origin' })
  } else if (!source && req.get('Sec-Fetch-Site') === 'cross-site' && req.method !== 'GET') {
    return res.status(403).json({ error: 'origin' })
  }
  next()
}

function cookieOptions(req, suffix) {
  const cross = process.env.AURA_CROSS_SITE === '1' && !!process.env.AURA_WEB_ORIGIN
  return {
    httpOnly: true, sameSite: cross ? 'none' : 'lax', partitioned: cross,
    secure: cross || req.secure || process.env.NODE_ENV === 'production',
    path: (process.env.AURA_COOKIE_PATH || req.baseUrl || '/api') + suffix,
  }
}
// Only the explicitly configured cross-site SPA can request a tab session.
function crossSiteApp(req) {
  const origin = req.get('Origin')
  return process.env.AURA_CROSS_SITE === '1' && origin?.startsWith('https://') && origin === process.env.AURA_WEB_ORIGIN
}
module.exports = { origin, cookieOptions, crossSiteApp }
