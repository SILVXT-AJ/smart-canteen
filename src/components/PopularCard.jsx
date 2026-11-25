import { useState } from 'react'
import { Utensils } from 'lucide-react'
import { cn, formatRupees } from '../lib/utils'
import QuantityStepper from './QuantityStepper'
import VegIndicator from './VegIndicator'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

/**
 * Compact horizontal card for the "Popular This Week" strip.
 */
export default function PopularCard({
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
        'flex w-72 shrink-0 items-center gap-3.5 rounded-2xl border border-flame/10 bg-surface p-3.5 transition-shadow duration-150 hover:shadow-sm sm:w-80',
        !isAvailable && 'opacity-65',
      )}
    >
      <div className="size-18 shrink-0 overflow-hidden rounded-xl bg-brioche">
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

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="mustard">Popular</Badge>
          <VegIndicator isVeg={isVeg} />
        </div>

        <h3 className="truncate text-sm font-semibold text-flame">{item.name}</h3>

        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-flame tabular-nums">
            {formatRupees(item.price)}
          </span>

          {!isAvailable ? (
            <span className="text-xs font-medium text-flame/65">Sold out</span>
          ) : quantity > 0 ? (
            <QuantityStepper
              quantity={quantity}
              itemName={item.name}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
            />
          ) : (
            <Button size="sm" onClick={onAdd}>
              Add
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
