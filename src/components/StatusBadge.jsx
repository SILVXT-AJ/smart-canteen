import { cn } from '../lib/utils'

const STATUS_STYLES = {
  pending: 'bg-mustard-tint text-flame border-mustard/40',
  preparing: 'bg-orange-tint text-flame border-orange/40',
  ready: 'bg-ready-tint text-flame border-flame/15',
  completed: 'bg-brioche text-flame border-flame/10',
  cancelled: 'bg-heat-tint text-flame border-heat/25',
}

/**
 * Semantic order status pill using soft tinted backgrounds and flame text.
 */
export default function StatusBadge({ status, className }) {
  const normalized = status?.toLowerCase() ?? 'pending'
  const style = STATUS_STYLES[normalized] ?? STATUS_STYLES.pending

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
        style,
        className,
      )}
    >
      {normalized}
    </span>
  )
}
