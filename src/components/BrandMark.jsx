import { UtensilsCrossed } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../lib/utils'

/**
 * Shared Smart Canteen brand mark and wordmark link.
 */
export default function BrandMark({ to = '/', compact = false, className }) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex min-h-11 items-center gap-2.5 rounded-xl text-flame transition-colors duration-150',
        className,
      )}
    >
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-heat text-white">
        <UtensilsCrossed className="size-4" aria-hidden="true" />
      </span>
      <span
        className={cn(
          'font-semibold tracking-tight text-flame',
          compact ? 'text-base' : 'text-lg',
        )}
      >
        Smart Canteen
      </span>
    </Link>
  )
}
