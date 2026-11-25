import { supabase } from '../supabase'

/**
 * Fetches all canteen menu items ordered by category then name.
 *
 * @returns {Promise<Array<{
 *   id: string,
 *   name: string,
 *   description: string | null,
 *   price: number,
 *   category: string,
 *   image_url: string | null,
 *   is_veg: boolean,
 *   is_available: boolean
 * }>>} List of menu items visible to the authenticated user.
 * @throws {Error} When Supabase is not configured or the query fails.
 */
export async function getMenuItems() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check your .env credentials.')
  }

  const { data, error } = await supabase
    .from('menu_items')
    .select('id, name, description, price, category, image_url, is_veg, is_available')
    .order('category', { ascending: true })
    .order('name', { ascending: true })

  if (error) {
    throw new Error(error.message || 'Could not load the menu.')
  }

  return data ?? []
}

/**
 * Fetches popular available menu items via the `get_popular_items` RPC.
 * Returns an empty array when the user is signed out or no orders exist yet.
 *
 * @param {{ days?: number, limit?: number }} [options] - Aggregation window and limit.
 * @returns {Promise<Array<{
 *   id: string,
 *   name: string,
 *   description: string | null,
 *   price: number,
 *   category: string,
 *   image_url: string | null,
 *   is_veg: boolean,
 *   is_available: boolean,
 *   times_ordered: number
 * }>>} Popular dishes ordered most frequently within the window.
 * @throws {Error} When Supabase is not configured or the RPC fails unexpectedly.
 */
export async function getPopularItems({ days = 7, limit = 8 } = {}) {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check your .env credentials.')
  }

  // Avoid an unauthenticated RPC failure on initial load before sign-in.
  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData?.session) {
    return []
  }

  const { data, error } = await supabase.rpc('get_popular_items', {
    p_days: days,
    p_limit: limit,
  })

  if (error) {
    throw new Error(error.message || 'Could not load popular items.')
  }

  return data ?? []
}
