const { atomic } = require('../db/database')
const stays = require('../booking/stays')
const Router = require('../platform/async-router')
const { z } = require('zod')
const { requireAdmin } = require('../admin/admin')
const { readCatalogue } = require('../catalog/catalogue-source')
const { reviews, readReviewRatings } = require('./review-store')

const { summarize } = require('./review-summary')

const router = Router()
const text = z.string().trim().min(1).max(1000)
const jpegPrefix = 'data:image/jpeg;base64,'
const photo = z.string().max(420000).startsWith(jpegPrefix).refine(image => {
  const encoded = image.slice(jpegPrefix.length)
  const bytes = Buffer.from(encoded, 'base64')
  return bytes.length >= 5 && bytes.toString('base64') === encoded &&
    bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) && bytes.subarray(-2).equals(Buffer.from([0xff, 0xd9]))
})
const reviewInput = z.object({
  id: z.string().regex(/^[a-z0-9-]{8,100}$/i),
  rating: z.number().int().min(1).max(5),
  message: text,
  images: z.array(photo).max(3),
})

router.get('/hotels/ratings', async (_request, response) => {
  response.set('Cache-Control', 'no-store').json(await readReviewRatings())
})

router.get('/hotels/:hotelId/reviews', async (request, response) => {
  response.set('Cache-Control', 'no-store').json((await reviews.read({ hotelId: request.params.hotelId })).filter(review => review.hotelId === request.params.hotelId))
})

router.post('/hotels/:hotelId/reviews/summary', async (request, response) => {
  const input = z.object({ language: z.enum(['ru', 'en']) }).strict().safeParse(request.body)
  if (!input.success) return response.status(400).json({ error: 'invalid_summary_request' })
  const { hotelId } = request.params
  const entries = await reviews.read({ hotelId, summary: true })
  try {
    return response.json(await summarize(hotelId, input.data.language, entries))
  } catch {
    return response.status(503).json({ error: 'summary_unavailable' })
  }
})

// Account routes also use the guest bearer-token fallback on Safari.
router.post('/hotels/:hotelId/reviews', (_req, res) => res.status(403).json({ error: 'stay_required' }))
router.post('/accounts/hotels/:hotelId/reviews', async (request, response) => {
  const parsed = reviewInput.safeParse(request.body)
  const booking = z.string().uuid().safeParse(request.body?.bookingId)
  if (!parsed.success || !booking.success) return response.status(400).json({ error: 'invalid_review' })
  const hotelId = request.params.hotelId
  const result = await atomic(async () => {
    await stays.lockHotel(hotelId)
    const b = await stays.load(booking.data, request.owner)
    if (!b || b.hotelId !== hotelId || b.status !== 'completed') return { code: 403, error: 'stay_required' }
    if (b.reviewId && b.reviewId !== parsed.data.id) return { code: 409, error: 'already_reviewed' }
    const all = await reviews.read({ hotelId })
    const existing = all.find(review => review.hotelId === hotelId && review.id === parsed.data.id)
    if (existing) return b.reviewId === existing.id ? { code: 200, review: existing } : { code: 409, error: 'duplicate' }
    const review = { ...parsed.data, hotelId, createdAt: new Date().toISOString() }
    await stays.save({ ...b, reviewId: review.id })
    await reviews.save(review)
    await require('../catalog/catalogue-index').recordRating(hotelId, review.rating)
    return { code: 201, review }
  })
  response.status(result.code).json(result.review ?? { error: result.error })
})

router.get('/admin/reviews', requireAdmin, async (_request, response) => {
  const hotels = new Map((await readCatalogue()).map(hotel => [hotel.id, hotel.name]))
  return response.json((await reviews.read()).map(({ images, ...review }) => ({ ...review, hotelName: hotels.get(review.hotelId) ?? review.hotelId })))
})

router.post('/admin/reviews/:hotelId/:id/reply', requireAdmin, async (request, response) => {
  const parsed = text.safeParse(request.body?.text)
  if (!parsed.success) return response.status(400).json({ error: 'invalid_message' })
  const all = await reviews.read({ hotelId: request.params.hotelId })
  const index = all.findIndex(review => review.hotelId === request.params.hotelId && review.id === request.params.id)
  if (index < 0) return response.status(404).json({ error: 'review_not_found' })
  if (all[index].reply) return response.status(409).json({ error: 'already_answered' })
  all[index].reply = { text: parsed.data, createdAt: new Date().toISOString() }
  await reviews.save(all[index])
  return response.json(all[index])
})

module.exports = router
