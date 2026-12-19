import { formatRupees } from '../../lib/utils'
import StatusBadge from '../StatusBadge'
import { Button } from '../ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '../ui/card'

const NEXT_STEP_ACTION = {
  pending: { status: 'preparing', label: 'Start preparing' },
  preparing: { status: 'ready', label: 'Mark ready' },
  ready: { status: 'completed', label: 'Mark completed' },
}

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
 * Staff queue card displaying customer metadata, line items, and single-step
 * status transition controls.
 */
export default function AdminOrderCard({ order, busy = false, onUpdateStatus }) {
  const primaryAction = NEXT_STEP_ACTION[order.status] ?? null
  const canCancel = order.status === 'pending' || order.status === 'preparing'

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-base font-semibold text-flame tabular-nums">
              Order #{order.order_number}
            </h2>
            <span className="text-sm font-medium text-flame/80">
              {order.customer_name || 'Student'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-flame/65">
            <time dateTime={order.created_at}>{formatOrderTime(order.created_at)}</time>
            {order.customer_email && <span>{order.customer_email}</span>}
          </div>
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

        {(primaryAction || canCancel) && (
          <div className="flex flex-wrap items-center gap-2">
            {canCancel && (
              <Button
                variant="destructive"
                size="sm"
                disabled={busy}
                onClick={() => onUpdateStatus(order.id, 'cancelled')}
              >
                Cancel
              </Button>
            )}
            {primaryAction && (
              <Button
                size="sm"
                disabled={busy}
                onClick={() => onUpdateStatus(order.id, primaryAction.status)}
              >
                {busy ? 'Updating...' : primaryAction.label}
              </Button>
            )}
          </div>
        )}
      </CardFooter>
    </Card>
  )
}
