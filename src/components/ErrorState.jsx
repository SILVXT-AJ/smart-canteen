import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './ui/button'

/**
 * Accessible error callout with icon, message, and retry action.
 */
export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this content right now.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-heat/25 bg-heat-tint p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-heat" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold text-flame">{title}</h2>
          <p className="text-sm text-flame/80">{message}</p>
        </div>
      </div>

      {onRetry && (
        <Button variant="outline" onClick={onRetry} className="shrink-0">
          <RefreshCw data-icon="inline-start" aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  )
}
