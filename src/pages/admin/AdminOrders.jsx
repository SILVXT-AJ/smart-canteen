import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ClipboardList, Radio, RefreshCw, WifiOff } from 'lucide-react'
import AppShell from '../../components/AppShell'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'
import Toast from '../../components/Toast'
import AdminOrderCard from '../../components/admin/AdminOrderCard'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import { useAuth } from '../../context/auth-context'
import { getAdminOrders, updateOrderStatus } from '../../lib/api/admin'
import { getFriendlyError } from '../../lib/errors'
import { useOrderStream } from '../../lib/useOrderStream'
import { cn } from '../../lib/utils'

const STATUS_TABS = [
  { key: 'All', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
]

function QueueSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading order queue">
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-11 w-24 shrink-0 rounded-2xl" />
        ))}
      </div>
      {Array.from({ length: 3 }).map((_, idx) => (
        <Skeleton key={idx} className="h-44 w-full rounded-2xl" />
      ))}
    </div>
  )
}

export default function AdminOrders() {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null

  const [orders, setOrders] = useState([])
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [statusFilter, setStatusFilter] = useState('All')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [mutatingId, setMutatingId] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const toastTimerRef = useRef(null)

  const showToast = useCallback((message) => {
    setToastMessage(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToastMessage(''), 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const silentRefresh = useCallback(() => {
    if (!userId) return
    getAdminOrders()
      .then((data) => {
        setOrders(data)
        setLoadError('')
        setLoadedUserId(userId)
      })
      .catch(() => {})
  }, [userId])

  const manualRefresh = useCallback(() => {
    if (!userId) return
    setIsRefreshing(true)
    setLoadError('')
    getAdminOrders()
      .then((data) => {
        setOrders(data)
        setLoadedUserId(userId)
      })
      .catch((err) => {
        setLoadError(getFriendlyError(err, 'Could not load the order queue. Try again.'))
        setLoadedUserId(userId)
      })
      .finally(() => setIsRefreshing(false))
  }, [userId])

  useEffect(() => {
    if (authLoading || !userId) return undefined
    let active = true

    getAdminOrders()
      .then((data) => {
        if (!active) return
        setOrders(data)
        setLoadError('')
        setLoadedUserId(userId)
      })
      .catch((err) => {
        if (!active) return
        setLoadError(getFriendlyError(err, 'Could not load the order queue. Try again.'))
        setLoadedUserId(userId)
      })

    return () => {
      active = false
    }
  }, [authLoading, userId])

  const streamStatus = useOrderStream({
    enabled: Boolean(userId),
    onOrderUpdated: silentRefresh,
  })

  // Polling fallback when live SSE stream is reconnecting
  useEffect(() => {
    if (!userId || streamStatus === 'live') return undefined
    const id = window.setInterval(silentRefresh, 15_000)
    return () => window.clearInterval(id)
  }, [userId, streamStatus, silentRefresh])

  async function handleUpdateStatus(orderId, nextStatus) {
    if (mutatingId) return
    setMutatingId(orderId)
    setActionError('')

    try {
      const updated = await updateOrderStatus(orderId, nextStatus)
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, status: updated.status, updated_at: updated.updated_at }
            : order,
        ),
      )
      const target = orders.find((o) => o.id === orderId)
      const label = target ? `Order #${target.order_number}` : 'Order'
      showToast(`${label} marked ${nextStatus}`)
    } catch (err) {
      setActionError(getFriendlyError(err, 'Could not update order status. Try again.'))
    } finally {
      setMutatingId(null)
    }
  }

  const statusCounts = useMemo(() => {
    const counts = { All: orders.length }
    for (const order of orders) {
      counts[order.status] = (counts[order.status] ?? 0) + 1
    }
    return counts
  }, [orders])

  const visibleOrders = useMemo(() => {
    if (statusFilter === 'All') return orders
    return orders.filter((order) => order.status === statusFilter)
  }, [orders, statusFilter])

  const isLoading = authLoading || (Boolean(userId) && loadedUserId !== userId)
  const isLive = streamStatus === 'live'

  return (
    <AppShell title="Orders Queue">
      {isLoading ? (
        <QueueSkeleton />
      ) : loadError ? (
        <ErrorState
          title="Could not load orders queue"
          message={loadError}
          onRetry={manualRefresh}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-full border border-flame/10 bg-surface px-3 py-1.5 text-xs font-medium text-flame/80"
            >
              {isLive ? (
                <Radio className="size-3.5 text-veg" aria-hidden="true" />
              ) : (
                <WifiOff className="size-3.5 text-orange" aria-hidden="true" />
              )}
              <span>{isLive ? 'Live updates active' : 'Syncing via 15s refresh'}</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={isRefreshing}
              onClick={manualRefresh}
            >
              <RefreshCw data-icon="inline-start" aria-hidden="true" />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>

          <div
            role="tablist"
            aria-label="Filter queue by order status"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {STATUS_TABS.map(({ key, label }) => {
              const isActive = statusFilter === key
              const count = statusCounts[key] ?? 0
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setStatusFilter(key)}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'border-mustard bg-mustard text-flame font-semibold'
                      : 'border-flame/10 bg-surface text-flame hover:bg-orange-tint',
                  )}
                >
                  <span>{label}</span>
                  <span className="text-xs text-flame/72 tabular-nums">{count}</span>
                </button>
              )
            })}
          </div>

          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-heat/25 bg-heat-tint px-4 py-3 text-sm text-flame"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-heat" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
          )}

          {visibleOrders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={statusFilter === 'All' ? 'No orders yet' : `No ${statusFilter} orders`}
              description={
                statusFilter === 'All'
                  ? 'Incoming student orders will appear here automatically.'
                  : 'Switch tabs or wait for incoming orders to enter this stage.'
              }
              actionLabel={statusFilter === 'All' ? 'Refresh queue' : 'Show all orders'}
              onAction={
                statusFilter === 'All' ? manualRefresh : () => setStatusFilter('All')
              }
            />
          ) : (
            <div className="flex flex-col gap-4">
              {visibleOrders.map((order) => (
                <AdminOrderCard
                  key={order.id}
                  order={order}
                  busy={mutatingId === order.id}
                  onUpdateStatus={handleUpdateStatus}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <Toast message={toastMessage} onDismiss={() => setToastMessage('')} />
    </AppShell>
  )
}
