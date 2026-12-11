const { Router } = require('express')
const { z } = require('zod')
const { requireAdmin } = require('./admin')
const { readCatalogue } = require('./catalogue-source')
const { reviews, readReviewRatings } = require('./review-store')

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

router.get('/hotels/ratings', (_request, response) => {
  response.set('Cache-Control', 'no-store').json(readReviewRatings())
})

router.get('/hotels/:hotelId/reviews', (request, response) => {
  response.set('Cache-Control', 'no-store').json(reviews.read().filter(review => review.hotelId === request.params.hotelId))
})

router.post('/hotels/:hotelId/reviews', (request, response) => {
  const parsed = reviewInput.safeParse(request.body)
  if (!parsed.success) return response.status(400).json({ error: 'invalid_review' })
  const hotelId = request.params.hotelId
  if (!readCatalogue().some(hotel => hotel.id === hotelId)) return response.status(404).json({ error: 'hotel_not_found' })
  const all = reviews.read()
  const duplicate = all.find(review => review.hotelId === hotelId && review.id === parsed.data.id)
  if (duplicate) return response.json(duplicate)
  const review = { ...parsed.data, hotelId, createdAt: new Date().toISOString() }
  reviews.write([review, ...all])
  return response.status(201).json(review)
})

router.get('/admin/reviews', requireAdmin, (_request, response) => {
  const hotels = new Map(readCatalogue().map(hotel => [hotel.id, hotel.name]))
  return response.json(reviews.read().map(({ images, ...review }) => ({ ...review, hotelName: hotels.get(review.hotelId) ?? review.hotelId })))
})

router.post('/admin/reviews/:hotelId/:id/reply', requireAdmin, (request, response) => {
  const parsed = text.safeParse(request.body?.text)
  if (!parsed.success) return response.status(400).json({ error: 'invalid_message' })
  const all = reviews.read()
  const index = all.findIndex(review => review.hotelId === request.params.hotelId && review.id === request.params.id)
  if (index < 0) return response.status(404).json({ error: 'review_not_found' })
  if (all[index].reply) return response.status(409).json({ error: 'already_answered' })
  all[index].reply = { text: parsed.data, createdAt: new Date().toISOString() }
  reviews.write(all)
  return response.json(all[index])
})

module.exports = router
