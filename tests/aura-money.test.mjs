import assert from 'node:assert/strict'
import { test } from 'node:test'
import { currencies, formatMoney, fromRub, readCurrency, toRub } from '../src/aura-money.ts'

test('switches price display while keeping the ruble amount as the source of truth', () => {
  const amount = 119000
  assert.equal(fromRub(amount, 'RUB'), amount)
  assert.equal(fromRub(amount, 'EUR'), 1190)
  assert.equal(toRub(1190, 'EUR'), amount)
  assert.equal(toRub(102.25, 'USD'), 9202.5)
  assert.match(formatMoney(amount, 'ru', 'EUR'), /€/)
  assert.equal(fromRub(125, 'USD'), 1.39)
})

test('unknown or missing currency preferences fall back to RUB', () => {
  assert.deepEqual(currencies, ['RUB', 'EUR', 'USD'])
  assert.equal(readCurrency('USD'), 'USD')
  assert.equal(readCurrency('GBP'), 'RUB')
  assert.equal(readCurrency(null), 'RUB')
  assert.equal(readCurrency('invalid'), 'RUB')
  assert.equal(readCurrency('toString'), 'RUB')
})
