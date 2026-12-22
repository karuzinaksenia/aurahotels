const { db, atomic } = require('../db/database')
const { z } = require('zod')
const { getHotel } = require('../catalog/catalogue-index')
const router = require('../platform/async-router')()
const invalid = res => res.status(400).json({ error: 'invalid' })

router.post('/accounts/favorites/import', async (req, res) => {
  const parsed = z.object({ owner: z.literal(req.owner), ids: z.array(z.string().max(128)).max(1000) }).safeParse(req.body)
  if (!parsed.success) return invalid(res)
  const insert = db.prepare('INSERT INTO favorites SELECT ?,id FROM catalogue_hotels WHERE id=? ON CONFLICT DO NOTHING')
  await atomic(async () => {
    for (const id of parsed.data.ids) await insert.run(req.owner, id)
  })
  res.json(null)
})

router.put('/accounts/favorites/:hotel', async (req, res) => {
  const { hotel } = req.params
  if (typeof req.body?.saved !== 'boolean' || !await getHotel(hotel)) return invalid(res)
  const sql = req.body.saved ? 'INSERT INTO favorites SELECT ?,id FROM catalogue_hotels WHERE id=? ON CONFLICT DO NOTHING' : 'DELETE FROM favorites WHERE owner=? AND hotel=?'
  await db.prepare(sql).run(req.owner, hotel)
  res.json(null)
})

module.exports = router
