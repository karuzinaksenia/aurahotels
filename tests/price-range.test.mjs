import test from 'node:test'
import assert from 'node:assert/strict'
import { nearestBound, limitPrice, priceAt } from '../src/pages/catalog/priceBounds.ts'

test('track picks the nearest end and allows separating coincident prices', () => {
  assert.equal(nearestBound(20, 10, 70), 'minPrice')
  assert.equal(nearestBound(51, 10, 70), 'maxPrice')
  assert.equal(nearestBound(19, 20, 20), 'minPrice')
  assert.equal(nearestBound(21, 20, 20), 'maxPrice')
})

test('drag and keyboard stop at the opposite manual amount and at the ends', () => {
  assert.equal(limitPrice('minPrice', 500, 3.25, 77.95, 100), 77.95)
  assert.equal(limitPrice('maxPrice', 1, 3.25, 77.95, 100), 3.25)
  assert.equal(limitPrice('minPrice', -2, 20, 90, 100), 0)
  assert.equal(limitPrice('maxPrice', 102, 20, 90, 100), 100)
})

test('price track snaps to currency steps and includes both endpoints', () => {
  assert.equal(priceAt(0.321, 10000, 100), 3200)
  assert.equal(priceAt(0.521, 1000, 1), 521)
  assert.equal(priceAt(-0.02, 1730, 100), 0)
  assert.equal(priceAt(1, 1730, 100), 1730)
  assert.equal(priceAt(1.02, 1730, 100), 1730)
})
