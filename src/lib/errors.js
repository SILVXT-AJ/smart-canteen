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
 * Translates raw auth or network errors into short, friendly messages.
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
  if (msg.includes('invalid email') || msg.includes('enter a valid email')) {
    return 'Enter a valid email address.'
  }
  if (msg.includes('enter your full name')) {
    return 'Enter your full name.'
  }

  return fallback
}

/**
 * Translates data/API/network errors into short, friendly messages
 * without exposing raw database internals.
 */
export function getFriendlyError(error, fallback = 'Could not load data. Try again.') {
  if (isOfflineError(error)) {
    return 'You appear to be offline. Check your connection and try again.'
  }

  const msg = (error?.message ?? '').toLowerCase()
  if (!msg) return fallback

  if (msg.includes('not signed in') || error?.status === 401) {
    return 'Please sign in to continue.'
  }
  if (msg.includes('admin access') || error?.status === 403) {
    return 'Admin access is required.'
  }
  if (msg.includes('menu item not found')) {
    return 'This dish no longer exists. Refresh the menu.'
  }
  if (msg.includes('invalid status transition')) {
    return 'This order cannot be moved to that status.'
  }
  if (
    msg.includes('dish name') ||
    msg.includes('price must') ||
    msg.includes('category') ||
    msg.includes('image url') ||
    msg.includes('description must')
  ) {
    return error.message
  }
  if (msg.includes('cart is empty')) {
    return 'Your cart is empty.'
  }
  if (msg.includes('invalid quantity')) {
    return 'Choose between 1 and 20 of each item.'
  }
  if (msg.includes('no longer available')) {
    return 'An item in your cart is sold out. Remove it and try again.'
  }
  if (msg.includes('cannot be cancelled')) {
    return 'This order can no longer be cancelled.'
  }

  return fallback
}
