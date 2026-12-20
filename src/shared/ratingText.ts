import type { Hotel, Language, Text } from '../aura-catalog'

export function ratingText(hotel: Pick<Hotel, 'rating'>, language: Language, labels: Text) {
  return hotel.rating > 0
    ? new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(hotel.rating)
    : labels.noRating
}
