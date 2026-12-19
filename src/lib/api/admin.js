import { apiFetch } from './client'

/**
 * Fetches all canteen orders for the admin queue, optionally filtered by status.
 */
export async function getAdminOrders(status = '') {
  const query = status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : ''
  return apiFetch(`/api/admin/orders${query}`)
}

/**
 * Advances or cancels an order from the admin queue. Never auto-retried.
 */
export async function updateOrderStatus(orderId, status) {
  return apiFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

/**
 * Creates a new canteen menu item. Never auto-retried.
 */
export async function createMenuItem(payload) {
  return apiFetch('/api/admin/menu', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/**
 * Updates fields or availability on an existing menu item. Never auto-retried.
 */
export async function updateMenuItem(id, payload) {
  return apiFetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

/**
 * Deletes a menu item while keeping historical order items intact.
 */
export async function deleteMenuItem(id) {
  return apiFetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
