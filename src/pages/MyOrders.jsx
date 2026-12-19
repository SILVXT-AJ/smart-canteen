import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, ClipboardList, RefreshCw } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import OrderCard from '../components/OrderCard'
import Toast from '../components/Toast'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { useAuth } from '../context/auth-context'
import { cancelOrder, getMyOrders } from '../lib/api/orders'
import { getFriendlyError } from '../lib/errors'
import { useOrderStream } from '../lib/useOrderStream'

function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading orders">
      {Array.from({ length: 3 }).map((_, idx) => (
        <Skeleton key={idx} className="h-44 w-full rounded-2xl" />
      ))}
    </div>
  )
}

export default function MyOrders() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const userId = user?.id ?? null

  const [orders, setOrders] = useState([])
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [cancellingId, setCancellingId] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [toastMessage, setToastMessage] = useState(() =>
    location.state?.orderPlaced ? 'Order placed!' : '',
  )
  const toastTimerRef = useRef(null)

  const showToast = useCallback((message) => {
    setToastMessage(message)
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('')
    }, 3000)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (location.state?.orderPlaced) {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current)
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage('')
      }, 3000)
      navigate('/orders', { replace: true, state: null })
    }
  }, [location.state, navigate])

  const refreshOrders = useCallback(() => {
    if (!userId) return
    setIsRefreshing(true)
    setLoadError('')
    getMyOrders()
      .then((data) => {
        setOrders(data)
        setLoadedUserId(userId)
      })
      .catch((err) => {
        setLoadError(getFriendlyError(err, 'Could not load your orders. Try again.'))
        setLoadedUserId(userId)
      })
      .finally(() => {
        setIsRefreshing(false)
      })
  }, [userId])

  useEffect(() => {
    if (authLoading || !userId) return undefined
    let active = true

    getMyOrders()
      .then((data) => {
        if (!active) return
        setOrders(data)
        setLoadError('')
        setLoadedUserId(userId)
      })
      .catch((err) => {
        if (!active) return
        setLoadError(getFriendlyError(err, 'Could not load your orders. Try again.'))
        setLoadedUserId(userId)
      })

    return () => {
      active = false
    }
  }, [authLoading, userId])

  const silentRefresh = useCallback(() => {
    if (!userId) return
    getMyOrders()
      .then((data) => {
        setOrders(data)
        setLoadError('')
      })
      .catch(() => {})
  }, [userId])

  const streamStatus = useOrderStream({
    enabled: isAuthenticated && Boolean(userId),
    onOrderUpdated: silentRefresh,
  })

  // Poll every 15s only as fallback when SSE is not live while active orders exist
  const hasActiveOrder = orders.some(
    (order) =>
      order.status === 'pending' ||
      order.status === 'preparing' ||
      order.status === 'ready',
  )

  useEffect(() => {
    if (!isAuthenticated || !hasActiveOrder || streamStatus === 'live') return undefined
    const id = window.setInterval(silentRefresh, 15_000)
    return () => window.clearInterval(id)
  }, [isAuthenticated, hasActiveOrder, streamStatus, silentRefresh])

  async function handleCancel(orderId) {
    if (cancellingId) return
    setCancellingId(orderId)
    setActionError('')

    try {
      await cancelOrder(orderId)
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: 'cancelled' } : order,
        ),
      )
      showToast('Order cancelled')
    } catch (err) {
      setActionError(getFriendlyError(err, 'Could not cancel this order. Try again.'))
    } finally {
      setCancellingId(null)
    }
  }

  const isLoading =
    authLoading ||
    (isAuthenticated && Boolean(userId) && loadedUserId !== userId)

  return (
    <AppShell title="My Orders">
      {isLoading ? (
        <OrdersSkeleton />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={ClipboardList}
          title="Sign in to view your orders"
          description="Sign in with your student account to track order status and cancel pending orders."
          actionLabel="Sign in"
          onAction={() => navigate('/login')}
        />
      ) : loadError ? (
        <ErrorState
          title="Could not load orders"
          message={loadError}
          onRetry={refreshOrders}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="Once you place an order from the menu, you can track its status here."
          actionLabel="Browse menu"
          onAction={() => navigate('/')}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-flame/72">Newest orders first</p>
            <Button
              variant="outline"
              size="sm"
              disabled={isRefreshing}
              onClick={refreshOrders}
            >
              <RefreshCw data-icon="inline-start" aria-hidden="true" />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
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

          <div className="flex flex-col gap-4">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                cancelling={cancellingId === order.id}
                onCancel={handleCancel}
              />
            ))}
          </div>
        </div>
      )}

      <Toast message={toastMessage} onDismiss={() => setToastMessage('')} />
    </AppShell>
  )
}
