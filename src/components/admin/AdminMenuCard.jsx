import { useState } from 'react'
import { Pencil, Trash2, Utensils } from 'lucide-react'
import { cn, formatRupees } from '../../lib/utils'
import VegIndicator from '../VegIndicator'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'

/**
 * Staff menu management card with availability toggle, edit trigger, and
 * two-step inline delete confirmation.
 */
export default function AdminMenuCard({
  item,
  busy = false,
  onToggleAvailability,
  onEdit,
  onDelete,
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const isAvailable = item.is_available !== false
  const isVeg = item.is_veg !== false
  const showImage = Boolean(item.image_url) && !imgFailed

  return (
    <article
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-flame/10 bg-surface',
        !isAvailable && 'opacity-75',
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

        <div className="absolute top-3 left-3">
          <Badge variant="outline" className="bg-surface">
            {item.category}
          </Badge>
        </div>
        <div className="absolute top-3 right-3">
          <Badge variant={isAvailable ? 'mustard' : 'outline'} className={!isAvailable ? 'bg-surface' : ''}>
            {isAvailable ? 'Available' : 'Sold out'}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base leading-snug font-semibold text-flame">
              {item.name}
            </h2>
            <VegIndicator isVeg={isVeg} className="mt-0.5" />
          </div>

          {item.description && (
            <p className="line-clamp-2 text-sm leading-relaxed text-flame/65">
              {item.description}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-flame/10 pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base font-semibold text-flame tabular-nums">
              {formatRupees(item.price)}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onToggleAvailability(item)}
            >
              {isAvailable ? 'Mark sold out' : 'Mark available'}
            </Button>
          </div>

          {confirmDelete ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-heat/25 bg-heat-tint px-3 py-2">
              <span className="text-xs font-medium text-flame">Delete this dish?</span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busy}
                  onClick={() => onDelete(item.id)}
                >
                  {busy ? 'Deleting...' : 'Confirm'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => onEdit(item)}
              >
                <Pencil data-icon="inline-start" aria-hidden="true" />
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 data-icon="inline-start" aria-hidden="true" />
                Delete
              </Button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
