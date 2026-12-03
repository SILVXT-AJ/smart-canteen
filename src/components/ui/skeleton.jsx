import { cn } from '../../lib/utils'

/**
 * Flat, calm loading placeholder block without pulsing animation.
 */
export function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn('rounded-xl bg-flame/8', className)}
      {...props}
    />
  )
}
