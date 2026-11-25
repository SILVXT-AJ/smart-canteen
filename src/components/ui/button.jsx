import { forwardRef } from 'react'
import { cn } from '../../lib/utils'

const VARIANT_CLASSES = {
  default: 'bg-heat text-white hover:bg-heat-hover',
  outline: 'border border-flame/15 bg-surface text-flame hover:bg-brioche',
  ghost: 'text-flame hover:bg-flame/5',
  secondary: 'bg-brioche text-flame hover:bg-orange-tint',
  destructive: 'border border-heat/25 bg-heat-tint text-flame hover:bg-heat hover:text-white',
}

const SIZE_CLASSES = {
  default: 'min-h-11 px-4 py-2.5 text-sm',
  sm: 'min-h-11 px-3 py-2 text-xs',
  lg: 'min-h-12 px-6 py-3 text-base',
  icon: 'size-11 p-0',
}

/**
 * Reusable accessible button primitive mapped to Smart Canteen tokens.
 */
export const Button = forwardRef(function Button(
  { className, variant = 'default', size = 'default', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heat disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
        VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.default,
        SIZE_CLASSES[size] ?? SIZE_CLASSES.default,
        className,
      )}
      {...props}
    />
  )
})
