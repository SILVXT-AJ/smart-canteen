import { useState } from 'react'
import { Utensils } from 'lucide-react'
import { cn, formatRupees } from '../lib/utils'
import QuantityStepper from './QuantityStepper'
import VegIndicator from './VegIndicator'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

/**
 * Menu item card with image fallback, 2-line description, veg/non-veg indicator,
 * rupee price, Add/stepper toggle, and sold-out state.
 */
export default function MenuCard({
  item,
  quantity = 0,
  onAdd,
  onIncrement,
  onDecrement,
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const isAvailable = item.is_available !== false
  const isVeg = item.is_veg !== false
  const showImage = Boolean(item.image_url) && !imgFailed

  return (
    <article
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-flame/10 bg-surface transition-shadow duration-150 hover:shadow-sm',
        !isAvailable && 'opacity-65',
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-brioche">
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
            <Utensils className="size-8" aria-hidden="true" />
          </div>
        )}

        {!isAvailable && (
          <div className="absolute top-3 right-3">
            <Badge variant="outline">Sold out</Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base leading-snug font-semibold text-flame">
              {item.name}
            </h3>
            <VegIndicator isVeg={isVeg} className="mt-0.5" />
          </div>

          {item.description && (
            <p className="line-clamp-2 text-sm leading-relaxed text-flame/65">
              {item.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-base font-semibold text-flame tabular-nums">
            {formatRupees(item.price)}
          </span>

          {!isAvailable ? (
            <Button disabled size="sm">
              Sold out
            </Button>
          ) : quantity > 0 ? (
            <QuantityStepper
              quantity={quantity}
              itemName={item.name}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
            />
          ) : (
            <Button onClick={onAdd} size="sm">
              Add
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
