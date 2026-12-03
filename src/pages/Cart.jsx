import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ShoppingBag } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import CartLine from '../components/CartLine'
import CartSummary from '../components/CartSummary'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import { Skeleton } from '../components/ui/skeleton'
import { useAuth } from '../context/auth-context'
import { useCart } from '../context/cart-context'
import { getMenuItems } from '../lib/api/menu'
import { placeOrder } from '../lib/api/orders'
import { getFriendlyError } from '../lib/errors'

function CartSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3" aria-busy="true" aria-label="Loading cart">
      <div className="flex flex-col gap-3 lg:col-span-2">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Skeleton key={idx} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  )
}

export default function Cart() {
  const navigate = useNavigate()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const userId = user?.id ?? null
  const { items, totalCount, updateQuantity, removeItem, clearCart } = useCart()

  const [menuItems, setMenuItems] = useState([])
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [isRetrying, setIsRetrying] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [orderError, setOrderError] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleRetry = useCallback(() => {
    if (!userId) return
    setIsRetrying(true)
    setLoadError('')
    getMenuItems()
      .then((data) => {
        setMenuItems(data)
        setLoadedUserId(userId)
      })
      .catch((err) => {
        setLoadError(getFriendlyError(err, 'Could not load your cart items. Try again.'))
        setLoadedUserId(userId)
      })
      .finally(() => {
        setIsRetrying(false)
      })
  }, [userId])

  useEffect(() => {
    if (authLoading || !userId || items.length === 0) return undefined
    let active = true

    getMenuItems()
      .then((data) => {
        if (!active) return
        setMenuItems(data)
        setLoadError('')
        setLoadedUserId(userId)
      })
      .catch((err) => {
        if (!active) return
        setLoadError(getFriendlyError(err, 'Could not load your cart items. Try again.'))
        setLoadedUserId(userId)
      })

    return () => {
      active = false
    }
  }, [authLoading, userId, items.length])

  const menuById = useMemo(
    () => new Map(menuItems.map((item) => [item.id, item])),
    [menuItems],
  )

  const cartLines = useMemo(() => {
    return items
      .map((line) => {
        const item = menuById.get(line.menu_item_id)
        if (!item) return null
        return { ...line, item }
      })
      .filter(Boolean)
  }, [items, menuById])

  const estimatedTotal = useMemo(
    () => cartLines.reduce((sum, line) => sum + Number(line.item.price) * line.quantity, 0),
    [cartLines],
  )

  const hasUnavailableItems = cartLines.some((line) => line.item.is_available === false)
  const isLoading =
    authLoading ||
    isRetrying ||
    (isAuthenticated && items.length > 0 && Boolean(userId) && loadedUserId !== userId)

  async function handlePlaceOrder() {
    if (submitting || items.length === 0) return
    setSubmitting(true)
    setOrderError('')

    try {
      await placeOrder({
        items: items.map(({ menu_item_id, quantity }) => ({ menu_item_id, quantity })),
        note: note.trim() || null,
      })
      clearCart()
      navigate('/orders', { replace: true, state: { orderPlaced: true } })
    } catch (err) {
      setOrderError(getFriendlyError(err, 'Could not place your order. Try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell title="Cart">
      {isLoading ? (
        <CartSkeleton />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={ShoppingBag}
          title="Sign in to checkout"
          description="Your cart stays saved here. Sign in with your student account to place an order."
          actionLabel="Sign in"
          onAction={() => navigate('/login')}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add dishes from the canteen menu to start your order."
          actionLabel="Browse menu"
          onAction={() => navigate('/')}
        />
      ) : loadError ? (
        <ErrorState
          title="Could not load cart details"
          message={loadError}
          onRetry={handleRetry}
        />
      ) : cartLines.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Items no longer available"
          description="The items in your saved cart could not be found on today’s menu."
          actionLabel="Clear cart & browse menu"
          onAction={() => {
            clearCart()
            navigate('/')
          }}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-3 lg:col-span-2">
            {orderError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-heat/25 bg-heat-tint px-4 py-3 text-sm text-flame"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-heat" aria-hidden="true" />
                <span>{orderError}</span>
              </div>
            )}

            {cartLines.map(({ menu_item_id, quantity, item }) => (
              <CartLine
                key={menu_item_id}
                item={item}
                quantity={quantity}
                disabled={submitting}
                onIncrement={() => {
                  if (quantity < 20) updateQuantity(menu_item_id, quantity + 1)
                }}
                onDecrement={() => updateQuantity(menu_item_id, quantity - 1)}
                onRemove={() => removeItem(menu_item_id)}
              />
            ))}
          </div>

          <CartSummary
            itemCount={totalCount}
            total={estimatedTotal}
            note={note}
            onNoteChange={setNote}
            onPlaceOrder={handlePlaceOrder}
            submitting={submitting}
            hasUnavailableItems={hasUnavailableItems}
          />
        </div>
      )}
    </AppShell>
  )
}
