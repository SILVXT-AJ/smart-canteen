import assert from 'node:assert/strict'
import test from 'node:test'
import { getFriendlyError } from './errors.js'
import { formatRupees } from './utils.js'

test('formatRupees omits decimals for whole numbers and keeps two decimals otherwise', () => {
  assert.equal(formatRupees(45), '₹45')
  assert.equal(formatRupees(45.0), '₹45')
  assert.equal(formatRupees(45.5), '₹45.50')
  assert.equal(formatRupees(0), '₹0')
})

test('getFriendlyError translates order and offline errors cleanly', () => {
  assert.match(getFriendlyError(new Error('Invalid quantity')), /1 and 20/i)
  assert.match(getFriendlyError(new Error('An item is no longer available')), /sold out/i)
  assert.match(getFriendlyError(new Error('Order cannot be cancelled')), /no longer be cancelled/i)
  assert.match(getFriendlyError(new TypeError('Failed to fetch')), /offline/i)
})
