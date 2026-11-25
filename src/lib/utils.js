import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Combines Tailwind classes safely without style conflicts.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Formats an amount in Indian Rupees, omitting decimals for whole numbers.
 */
export function formatRupees(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '₹0'
  const isWhole = Math.abs(num % 1) < 0.001
  return isWhole
    ? `₹${Math.round(num)}`
    : `₹${num.toFixed(2)}`
}
