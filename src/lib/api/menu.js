import { apiFetch } from './client'

/**
 * Fetches all canteen menu items ordered by category then name.
 *
 * @returns {Promise<Array>} Menu items list.
 */
export async function getMenuItems() {
  return apiFetch('/api/menu')
}

/**
 * Fetches popular available menu items based on recent non-cancelled orders.
 * Returns an empty array when unauthenticated.
 *
 * @param {{ days?: number, limit?: number }} [options] - Window and max items.
 * @returns {Promise<Array>} Popular dishes ordered by demand.
 */
export async function getPopularItems({ days = 7, limit = 8 } = {}) {
  try {
    const params = new URLSearchParams({
      days: String(days),
      limit: String(limit),
    })
    return await apiFetch(`/api/menu/popular?${params.toString()}`)
  } catch (err) {
    if (err?.status === 401) return []
    throw err
  }
}
