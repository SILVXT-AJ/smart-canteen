import { forwardRef } from 'react'
import { cn } from '../../lib/utils'

/**
 * Accessible form input styled with surface background and flame border.
 */
export const Input = forwardRef(function Input(
  { className, type = 'text', ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex min-h-11 w-full rounded-xl border border-flame/15 bg-surface px-3.5 py-2.5 text-sm text-flame transition-colors duration-150 placeholder:text-flame/55 focus-visible:border-heat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heat disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-heat',
        className,
      )}
      {...props}
    />
  )
})
