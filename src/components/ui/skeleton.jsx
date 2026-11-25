import { cn } from '../../lib/utils'

/**
 * Subtle loading placeholder using muted brioche/flame tint without heavy animation.
 */
export function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-xl bg-flame/8', className)}
      {...props}
    />
  )
}
