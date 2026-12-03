import { formatRupees } from '../lib/utils'
import StatusBadge from './StatusBadge'
import { Button } from './ui/button'
import { Card, CardContent, CardFooter, CardHeader } from './ui/card'

function formatOrderTime(isoTimestamp) {
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

/**
 * Student order card with status pill and pending-only cancel action.
 */
export default function OrderCard({ order, cancelling = false, onCancel }) {
  const canCancel = order.status === 'pending'

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold text-flame tabular-nums">
            Order #{order.order_number}
          </h2>
          <time
            dateTime={order.created_at}
            className="text-xs text-flame/65"
          >
            {formatOrderTime(order.created_at)}
          </time>
        </div>

        <StatusBadge status={order.status} />
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <ul className="flex flex-col gap-1.5 border-t border-flame/10 pt-3 text-sm">
          {(order.order_items ?? []).map((line) => (
            <li
              key={line.id}
              className="flex items-center justify-between gap-3 text-flame"
            >
              <span className="min-w-0 truncate">
                <span className="font-medium tabular-nums">{line.quantity}×</span>{' '}
                {line.item_name}
              </span>
              <span className="shrink-0 text-flame/80 tabular-nums">
                {formatRupees(Number(line.unit_price) * Number(line.quantity))}
              </span>
            </li>
          ))}
        </ul>

        {order.note && (
          <p className="rounded-xl bg-brioche px-3 py-2 text-xs text-flame/80">
            Note: {order.note}
          </p>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-flame/10 pt-4">
        <div className="flex items-baseline gap-2">
          <span className="text-xs text-flame/65">Total</span>
          <span className="text-base font-semibold text-flame tabular-nums">
            {formatRupees(order.total)}
          </span>
        </div>

        {canCancel && (
          <Button
            variant="destructive"
            size="sm"
            disabled={cancelling}
            onClick={() => onCancel(order.id)}
          >
            {cancelling ? 'Cancelling...' : 'Cancel order'}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
