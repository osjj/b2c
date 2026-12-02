import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultCurrencySettings, getDefaultCurrency } from './config'
import { formatMoney } from './money'

const usd = { locale: 'en', currency: 'USD', rate: 1 } as const
const eur = { locale: 'fr', currency: 'EUR', rate: defaultCurrencySettings.rates.EUR } as const

test('each locale starts in the configured display currency', () => {
  assert.equal(getDefaultCurrency('en'), 'USD')
  assert.equal(getDefaultCurrency('fr'), 'EUR')
  assert.equal(formatMoney(100, eur), new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR' }).format(92))
})

test('multiplication uses decimal inputs and a single half-away-from-zero rounding', () => {
  assert.equal(formatMoney('1.005', usd), '$1.01')
  assert.equal(formatMoney('-0.505', usd), '-$0.51')
  assert.equal(formatMoney('0.005', { ...usd, rate: 0.92 }), '$0.00')
  assert.equal(formatMoney('9007199254740993.125', usd), '$9,007,199,254,740,993.13')
  assert.equal(formatMoney('0.3335', { ...usd, rate: '3.00000000001' }), '$1.00')
})

test('configurable precision handles scientific notation and whole-unit rounding', () => {
  assert.equal(formatMoney(1e-7, { ...usd, rate: '1e7', roundingDecimals: 3 }), '$1.000')
  assert.equal(formatMoney('-9.5', { ...usd, roundingDecimals: 0 }), '-$10')
})

test('the displayed line total multiplies the rounded unit price by the quantity', () => {
  assert.match(formatMoney('12.34', eur), /11,35/)
  assert.match(formatMoney('12.34', { ...eur, quantity: 3 }), /34,05/)
  assert.throws(() => formatMoney('12.34', { ...eur, quantity: 1.5 }), RangeError)
})

test('invalid monetary inputs and rates are rejected', () => {
  for (const invalid of ['', '1e', 'NaN', '.', Number.POSITIVE_INFINITY]) {
    assert.throws(() => formatMoney(invalid, usd), RangeError)
  }
  assert.throws(() => formatMoney(2, { ...usd, rate: 0 }), RangeError)
  assert.throws(() => formatMoney(2, { ...usd, roundingDecimals: -1 }), RangeError)
})
