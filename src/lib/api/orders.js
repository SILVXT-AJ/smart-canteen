import { apiFetch } from './client'

/**
 * Places a student order using only menu_item_id and quantity lines.
 * Totals are calculated server-side; never auto-retried.
 *
 * @param {{ items: Array<{ menu_item_id: string, quantity: number }>, note?: string | null }} payload
 * @returns {Promise<string>} Created order UUID.
 */
export async function placeOrder({ items, note = null }) {
  const data = await apiFetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ items, note }),
  })
  return data.id
}

/**
 * Fetches the signed-in student's orders newest-first with nested line items.
 *
 * @returns {Promise<Array>} Student orders list.
 */
export async function getMyOrders() {
  return apiFetch('/api/orders')
}

/**
 * Cancels a pending order owned by the signed-in student. Never auto-retried.
 *
 * @param {string} orderId - Order UUID.
 * @returns {Promise<void>}
 */
export async function cancelOrder(orderId) {
  await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
  })
}
