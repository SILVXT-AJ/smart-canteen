function isOfflineError(error) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true
  }
  const msg = (error?.message ?? '').toLowerCase()
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed')
  )
}

/**
 * Translates raw Supabase Auth or network errors into short, friendly messages
 * without exposing raw database internals.
 *
 * @param {unknown} error - Caught error object.
 * @param {string} [fallback] - Default user-facing message.
 * @returns {string} Friendly error message safe for UI display.
 */
export function getFriendlyAuthError(error, fallback = 'Something went wrong. Please try again.') {
  if (isOfflineError(error)) {
    return 'You appear to be offline. Check your connection and try again.'
  }

  const msg = (error?.message ?? '').toLowerCase()
  if (!msg) return fallback

  if (msg.includes('invalid login credentials')) {
    return 'Email or password is incorrect. Please try again.'
  }
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your email address before logging in.'
  }
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return 'An account with this email already exists. Try logging in instead.'
  }
  if (msg.includes('password') && msg.includes('6')) {
    return 'Password must be at least 6 characters.'
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many attempts. Wait a moment and try again.'
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'Enter a valid email address.'
  }

  return fallback
}

/**
 * Translates data/RPC/network errors into short, friendly messages
 * without leaking raw Postgres or PostgREST internals.
 *
 * @param {unknown} error - Caught error object.
 * @param {string} [fallback] - Default user-facing message.
 * @returns {string} Friendly error message safe for UI display.
 */
export function getFriendlyError(error, fallback = 'Could not load data. Try again.') {
  if (isOfflineError(error)) {
    return 'You appear to be offline. Check your connection and try again.'
  }

  const msg = (error?.message ?? '').toLowerCase()
  if (!msg) return fallback

  if (msg.includes('not configured')) {
    return 'App configuration is incomplete. Check your .env file.'
  }
  if (msg.includes('not signed in') || msg.includes('jwt')) {
    return 'Please sign in to continue.'
  }

  return fallback
}
