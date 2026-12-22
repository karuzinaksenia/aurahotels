import React, { useId, useRef } from 'react'
import type { Text } from '../../../shared/hotel/catalog'
import type { Filters } from './filters'
import { fromRub, toRub, type Currency } from '../../../shared/currency/money'
import { limitPrice, nearestBound, priceAt, type Bound } from './priceBounds'

const bounds: Bound[] = ['minPrice', 'maxPrice']

type Props = {
  labels: Text
  filters: Filters
  currency: Currency
  priceLimit: number
  update: (patch: Partial<Filters>) => void
}

export function PriceRange({ labels, filters, currency, priceLimit, update }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number, bound: Bound, start: number, overlap: boolean }>()
  const errorId = useId()
  const limit = Math.max(1, Math.ceil(fromRub(priceLimit, currency)))
  const step = currency === 'RUB' ? 100 : 1
  const display = (bound: Bound) => filters[bound] === undefined ? undefined : fromRub(filters[bound], currency)
  const low = Math.min(limit, display('minPrice') ?? 0)
  const high = Math.min(limit, display('maxPrice') ?? limit)
  const invalid = (filters.minPrice ?? 0) > (filters.maxPrice ?? Infinity)
  const label = (bound: Bound) => (bound === 'minPrice' ? labels.min : labels.max) + ', ' + currency

  function edit(bound: Bound, amount?: number) {
    update({ [bound]: amount === undefined ? undefined : toRub(Math.max(0, amount), currency) })
  }

  function slide(bound: Bound, amount: number) {
    edit(bound, limitPrice(bound, amount, low, high, limit))
  }

  function position(x: number) {
    const rect = track.current.getBoundingClientRect()
    return (x - rect.left) / rect.width
  }

  function focusThumb(bound: Bound) {
    track.current.querySelector<HTMLInputElement>('[data-bound="' + bound + '"]')?.focus({ preventScroll: true })
  }

  function start(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return
    const ratio = position(e.clientX)
    const bound = nearestBound(ratio * limit, low, high)
    const distance = Math.abs(ratio - (bound === 'minPrice' ? low : high) / limit) * track.current.clientWidth
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, bound, start: e.clientX, overlap: low === high && distance < 13 }
    focusThumb(bound)
    if (distance > 10) slide(bound, priceAt(ratio, limit, step))
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || e.pointerId !== state.id || (state.overlap && e.clientX === state.start)) return
    if (state.overlap) {
      state.bound = e.clientX < state.start ? 'minPrice' : 'maxPrice'
      state.overlap = false
      focusThumb(state.bound)
    }
    slide(state.bound, priceAt(position(e.clientX), limit, step))
  }

  function keyboard(e: React.KeyboardEvent, bound: Bound, value: number) {
    const keys = { Home: 0, End: limit, ArrowLeft: value - step, ArrowDown: value - step,
      ArrowRight: value + step, ArrowUp: value + step, PageDown: value - step * 10, PageUp: value + step * 10 }
    if (!Object.hasOwn(keys, e.key)) return
    e.preventDefault()
    slide(bound, keys[e.key])
  }

  return <fieldset>
    <legend>{labels.price}</legend>
    <div className="aura-price-range">
      {bounds.map(bound => <label key={bound}>{label(bound)}
        <input type="number" min="0" step="any" inputMode={currency === 'RUB' ? 'numeric' : 'decimal'}
          placeholder={bound === 'minPrice' ? '0' : String(limit)} value={display(bound) ?? ''}
          onChange={e => edit(bound, e.target.value === '' ? undefined : e.target.valueAsNumber)}
          aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined} />
      </label>)}
    </div>
    <div className="aura-range-slider" onPointerDown={start} onPointerMove={move}
      onLostPointerCapture={() => { drag.current = undefined }}>
      <div className="aura-range-rail" ref={track}>
        <div className="aura-range-fill" style={{ left: low / limit * 100 + '%', right: (1 - high / limit) * 100 + '%' }} />
        {bounds.map(bound => {
          const value = bound === 'minPrice' ? low : high
          return <input key={bound} type="range" min={0} max={limit} step="any" data-bound={bound}
            aria-label={labels.price + ' · ' + label(bound)} value={value}
            aria-valuemin={bound === 'minPrice' ? 0 : low} aria-valuemax={bound === 'maxPrice' ? limit : high}
            onKeyDown={e => keyboard(e, bound, value)} onChange={e => slide(bound, e.target.valueAsNumber)} />
        })}
      </div>
    </div>
    {invalid && <p className="aura-search-error" id={errorId} role="alert">{labels.invalidPrice}</p>}
  </fieldset>
}
