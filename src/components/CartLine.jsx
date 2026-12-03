import { useState } from 'react'
import { Trash2, Utensils } from 'lucide-react'
import { cn, formatRupees } from '../lib/utils'
import QuantityStepper from './QuantityStepper'
import VegIndicator from './VegIndicator'

/**
 * Single cart item line with quantity stepper, line total, and remove action.
 */
export default function CartLine({
  item,
  quantity,
  disabled = false,
  onIncrement,
  onDecrement,
  onRemove,
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const isAvailable = item.is_available !== false
  const isVeg = item.is_veg !== false
  const showImage = Boolean(item.image_url) && !imgFailed

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-2xl border border-flame/10 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between',
        !isAvailable && 'border-heat/25 bg-heat-tint',
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-brioche">
          {showImage ? (
            <img
              src={item.image_url}
              alt={item.name}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-flame/40">
              <Utensils className="size-6" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <VegIndicator isVeg={isVeg} />
            <h3 className="truncate text-sm font-semibold text-flame">
              {item.name}
            </h3>
          </div>
          <p className="text-xs text-flame/65 tabular-nums">
            {formatRupees(item.price)} each
          </p>
          {!isAvailable && (
            <p className="text-xs font-medium text-heat">
              Sold out — remove this item to place your order
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <QuantityStepper
          quantity={quantity}
          itemName={item.name}
          disabled={disabled}
          onIncrement={onIncrement}
          onDecrement={onDecrement}
        />

        <span className="min-w-16 text-right text-sm font-semibold text-flame tabular-nums">
          {formatRupees(Number(item.price) * quantity)}
        </span>

        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remove ${item.name} from cart`}
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-flame/70 transition-colors duration-150 hover:bg-heat-tint hover:text-heat disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
