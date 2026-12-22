require('dotenv').config()
const express = require('express')
const app = express()
app.disable('x-powered-by')
if (process.env.AURA_TRUST_PROXY === '1') app.set('trust proxy', 1)
// Render probes frequently. Keep its process check independent of sleeping Neon computes.
app.get('/ready', (_req, res) => res.sendStatus(200))
app.use([...new Set(['/api', process.env.AURA_COOKIE_PATH].filter(Boolean))], express.json({ limit: '12mb' }), require('./stubs/api'))
app.use((_req, res) => res.status(404).json({ error: 'not_found' }))
app.use((error, _req, res, _next) => {
  console.error('Aura API', error.code || error.name)
  res.status(error.status === 413 ? 413 : error.status === 400 ? 400 : 500).json({ error: 'request_failed' })
})
if (require.main === module) app.listen(Number(process.env.PORT || 8080), () => {
  console.log('Aura API ready')
  require('./stubs/api/booking/booking-mail').wake()
})
module.exports = app
