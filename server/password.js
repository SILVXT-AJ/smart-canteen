import crypto from 'node:crypto'

/**
 * Hashes a plaintext password using per-user random salt and scrypt.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

/**
 * Timing-safe verification of a plaintext password against a stored `salt:hash`.
 */
export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash ?? '').split(':')
  if (!salt || !keyHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(keyHex, 'hex')
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected)
}
