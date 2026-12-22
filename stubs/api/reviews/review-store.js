const { collection } = require('../db/json-collection')
const { readCatalogue } = require('../catalog/catalogue-source')

const reviews = collection('reviews')

function summarizeRatings(entries, catalogue = []) {
  const totals = new Map()
  for (const { id, catalogueRating } of catalogue) {
    if (Number.isFinite(catalogueRating) && catalogueRating >= 1 && catalogueRating <= 5) {
      totals.set(id, { sum: catalogueRating, initialCount: 1, reviewCount: 0 })
    }
  }
  for (const { hotelId, rating } of entries) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) continue
    const total = totals.get(hotelId) ?? { sum: 0, initialCount: 0, reviewCount: 0 }
    total.sum += rating
    total.reviewCount += 1
    totals.set(hotelId, total)
  }
  return Object.fromEntries([...totals].map(([hotelId, { sum, initialCount, reviewCount }]) => [
    hotelId, { rating: sum / (initialCount + reviewCount), reviewCount },
  ]))
}

module.exports = { reviews, summarizeRatings, readReviewRatings: async catalogue => summarizeRatings(await reviews.read({ ratings: true }), catalogue ?? await readCatalogue()) }
