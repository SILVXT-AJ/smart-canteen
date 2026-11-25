const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  preparing: 'bg-sky-50 text-sky-800 border-sky-200',
  ready: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  completed: 'bg-stone-100 text-stone-700 border-stone-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
}

/**
 * Renders a semantic status pill matching the Smart Canteen color tokens.
 */
export default function StatusBadge({ status }) {
  const normalized = status?.toLowerCase() ?? 'pending'
  const style = STATUS_STYLES[normalized] ?? STATUS_STYLES.pending

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize transition-colors ${style}`}
    >
      {normalized}
    </span>
  )
}
