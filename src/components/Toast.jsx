import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { cn } from '../lib/utils'

/**
 * Lightweight accessible toast feedback banner with 150ms transitions.
 */
export default function Toast({
  message,
  tone = 'success',
  onDismiss,
  className,
}) {
  if (!message) return null

  const isError = tone === 'error'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={cn(
        'fixed right-4 bottom-20 left-4 z-30 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm text-flame shadow-sm transition-colors duration-150 sm:left-auto sm:right-6 lg:bottom-6',
        isError
          ? 'border-heat/25 bg-heat-tint'
          : 'border-flame/15 bg-surface',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {isError ? (
          <AlertCircle className="size-4 shrink-0 text-heat" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="size-4 shrink-0 text-heat" aria-hidden="true" />
        )}
        <p className="truncate font-medium text-flame">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-flame/70 transition-colors duration-150 hover:bg-brioche hover:text-flame"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
