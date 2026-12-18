export type Bound = 'minPrice' | 'maxPrice'

export function nearestBound(value: number, low: number, high: number): Bound {
  if (low === high) return value <= low ? 'minPrice' : 'maxPrice'
  return Math.abs(value - low) <= Math.abs(value - high) ? 'minPrice' : 'maxPrice'
}

export function limitPrice(bound: Bound, requested: number, low: number, high: number, limit: number) {
  const value = Math.max(0, Math.min(limit, requested))
  return bound === 'minPrice' ? Math.min(value, high) : Math.max(value, low)
}

export function priceAt(position: number, limit: number, step: number) {
  if (position <= 0) return 0
  if (position >= 1) return limit
  return Math.min(limit, Math.round(position * limit / step) * step)
}
