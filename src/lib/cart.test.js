import assert from 'node:assert/strict'
import test from 'node:test'
import { addCartItem, buildCheckoutLines, MAX_ITEM_QUANTITY, updateCartItem } from './cart.js'

test('cart quantity never exceeds MAX_ITEM_QUANTITY (20) on add or update', () => {
  let items = []
  for (let i = 0; i < 25; i++) {
    items = addCartItem(items, 'item-1')
  }
  assert.equal(items[0].quantity, MAX_ITEM_QUANTITY)

  items = updateCartItem(items, 'item-1', 99)
  assert.equal(items[0].quantity, MAX_ITEM_QUANTITY)
})

test('buildCheckoutLines drops stale menu_item_id values missing from live menu', () => {
  const stored = [
    { menu_item_id: 'valid-1', quantity: 2 },
    { menu_item_id: 'stale-999', quantity: 3 },
  ]
  const liveMenu = [{ id: 'valid-1', name: 'Masala Dosa', price: 45, is_available: true }]

  const { lines, checkoutItems, itemCount } = buildCheckoutLines(stored, liveMenu)
  assert.equal(lines.length, 1)
  assert.deepEqual(checkoutItems, [{ menu_item_id: 'valid-1', quantity: 2 }])
  assert.equal(itemCount, 2)
})
