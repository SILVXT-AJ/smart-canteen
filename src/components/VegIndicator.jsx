import { cn } from '../lib/utils'

/**
 * Standard vegetarian (green) or non-vegetarian (red) outlined square indicator.
 */
export default function VegIndicator({ isVeg = true, className }) {
  return (
    <span
      role="img"
      aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center rounded-sm border-2 bg-surface',
        isVeg ? 'border-veg' : 'border-nonveg',
        className,
      )}
    >
      <span
        className={cn('size-2 rounded-full', isVeg ? 'bg-veg' : 'bg-nonveg')}
      />
    </span>
  )
}
