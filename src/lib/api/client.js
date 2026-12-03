/**
 * Shared JSON fetch wrapper for the local Smart Canteen API.
 * Uses same-origin HttpOnly session cookies proxied via Vite (`/api`).
 *
 * @param {string} path - API path starting with `/api/...`.
 * @param {RequestInit} [options] - Optional fetch configuration.
 * @returns {Promise<any>} Parsed JSON payload.
 * @throws {Error} Friendly or server-supplied error message on failure.
 */
export async function apiFetch(path, options = {}) {
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }

  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers,
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(data?.error || 'Request failed. Try again.')
    error.status = response.status
    throw error
  }

  return data
}
