import { Minus, Plus } from 'lucide-react'
import { MAX_ITEM_QUANTITY } from '../lib/cart'
import { cn } from '../lib/utils'

/**
 * Reusable quantity stepper with minimum 44px touch targets.
 */
export default function QuantityStepper({
  quantity,
  itemName = 'item',
  maxQuantity = MAX_ITEM_QUANTITY,
  onIncrement,
  onDecrement,
  disabled = false,
  className,
}) {
  const atMax = quantity >= maxQuantity

  return (
    <div
      className={cn(
        'inline-flex min-h-11 items-center rounded-xl border border-flame/15 bg-brioche p-0.5',
        className,
      )}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onDecrement}
        aria-label={
          quantity <= 1
            ? `Remove ${itemName} from cart`
            : `Decrease quantity of ${itemName}`
        }
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-flame transition-colors duration-150 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>

      <span
        aria-live="polite"
        className="min-w-7 px-1 text-center text-sm font-semibold text-flame tabular-nums"
      >
        {quantity}
      </span>

      <button
        type="button"
        disabled={disabled || atMax}
        onClick={onIncrement}
        aria-label={`Increase quantity of ${itemName}`}
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-flame transition-colors duration-150 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
