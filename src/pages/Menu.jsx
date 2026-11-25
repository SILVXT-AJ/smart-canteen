import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SearchX, UtensilsCrossed } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import CategoryChips from '../components/CategoryChips'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import MenuCard from '../components/MenuCard'
import PopularCard from '../components/PopularCard'
import SearchInput from '../components/SearchInput'
import Toast from '../components/Toast'
import { Skeleton } from '../components/ui/skeleton'
import { useAuth } from '../context/auth-context'
import { useCart } from '../context/cart-context'
import { getMenuItems, getPopularItems } from '../lib/api/menu'
import { getFriendlyError } from '../lib/errors'

function MenuSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading menu">
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-11 w-24 shrink-0 rounded-2xl" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col overflow-hidden rounded-2xl border border-flame/10 bg-surface"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <div className="flex flex-col gap-3 p-4">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-5 w-14" />
                <Skeleton className="h-11 w-20 rounded-xl" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Menu() {
  const navigate = useNavigate()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const userId = user?.id ?? null
  const { addItem, updateQuantity, getQuantity } = useCart()

  const [menuItems, setMenuItems] = useState([])
  const [popularItems, setPopularItems] = useState([])
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [isRetrying, setIsRetrying] = useState(false)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [toastMessage, setToastMessage] = useState('')
  const toastTimerRef = useRef(null)

  const showToast = useCallback((message) => {
    setToastMessage(message)
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('')
    }, 2500)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const fetchMenuData = useCallback(async () => {
    const [allItems, popular] = await Promise.all([
      getMenuItems(),
      getPopularItems().catch(() => []),
    ])
    return { allItems, popular }
  }, [])

  const handleRetry = useCallback(() => {
    if (!userId) return
    setIsRetrying(true)
    setError('')
    fetchMenuData()
      .then(({ allItems, popular }) => {
        setMenuItems(allItems)
        setPopularItems(popular)
        setLoadedUserId(userId)
      })
      .catch((err) => {
        setError(getFriendlyError(err, 'Could not load the menu. Try again.'))
        setLoadedUserId(userId)
      })
      .finally(() => {
        setIsRetrying(false)
      })
  }, [fetchMenuData, userId])

  useEffect(() => {
    if (authLoading || !userId) return undefined

    let active = true

    fetchMenuData()
      .then(({ allItems, popular }) => {
        if (!active) return
        setMenuItems(allItems)
        setPopularItems(popular)
        setError('')
        setLoadedUserId(userId)
      })
      .catch((err) => {
        if (!active) return
        setError(getFriendlyError(err, 'Could not load the menu. Try again.'))
        setLoadedUserId(userId)
      })

    return () => {
      active = false
    }
  }, [authLoading, userId, fetchMenuData])

  const isLoading =
    authLoading ||
    isRetrying ||
    (isAuthenticated && Boolean(userId) && loadedUserId !== userId)

  const categories = useMemo(() => {
    const seen = new Set()
    menuItems.forEach((item) => {
      const cat = item.category?.trim()
      if (cat) seen.add(cat)
    })
    return Array.from(seen)
  }, [menuItems])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        item.category?.trim() === selectedCategory
      const matchesSearch =
        !normalizedQuery ||
        item.name?.toLowerCase().includes(normalizedQuery)
      return matchesCategory && matchesSearch
    })
  }, [menuItems, normalizedQuery, selectedCategory])

  const showPopularSection =
    popularItems.length > 0 && !normalizedQuery && selectedCategory === 'All'

  function handleAdd(item) {
    addItem(item.id)
    showToast(`Added ${item.name} to cart`)
  }

  function handleClearFilters() {
    setSearchQuery('')
    setSelectedCategory('All')
  }

  return (
    <AppShell
      title="Menu"
      searchSlot={
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search dishes..."
        />
      }
    >
      {isLoading ? (
        <MenuSkeleton />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="Sign in to browse the menu"
          description="Please sign in with your student account to view today’s dishes and place orders."
          actionLabel="Sign in"
          onAction={() => navigate('/login')}
        />
      ) : error ? (
        <ErrorState
          title="Could not load menu"
          message={error}
          onRetry={handleRetry}
        />
      ) : menuItems.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No menu items available"
          description="The canteen menu does not have any items yet. Check back shortly."
          actionLabel="Refresh menu"
          onAction={handleRetry}
        />
      ) : (
        <div className="flex flex-col gap-8">
          <CategoryChips
            categories={categories}
            activeCategory={selectedCategory}
            onSelect={setSelectedCategory}
          />

          {showPopularSection && (
            <section aria-labelledby="popular-heading" className="flex flex-col gap-3">
              <h2
                id="popular-heading"
                className="text-lg font-semibold tracking-tight text-flame"
              >
                Popular This Week
              </h2>
              <div className="flex gap-4 overflow-x-auto pb-1">
                {popularItems.map((item) => {
                  const qty = getQuantity(item.id)
                  return (
                    <PopularCard
                      key={item.id}
                      item={item}
                      quantity={qty}
                      onAdd={() => handleAdd(item)}
                      onIncrement={() => updateQuantity(item.id, qty + 1)}
                      onDecrement={() => updateQuantity(item.id, qty - 1)}
                    />
                  )
                })}
              </div>
            </section>
          )}

          <section aria-labelledby="all-items-heading" className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="all-items-heading"
                className="text-lg font-semibold tracking-tight text-flame"
              >
                {selectedCategory === 'All' ? 'All Items' : selectedCategory}
              </h2>
              <span className="text-xs font-medium text-flame/65 tabular-nums">
                {filteredItems.length}{' '}
                {filteredItems.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {filteredItems.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No matching dishes"
                description="Try another search term or switch back to all categories."
                actionLabel="Clear filters"
                onAction={handleClearFilters}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredItems.map((item) => {
                  const qty = getQuantity(item.id)
                  return (
                    <MenuCard
                      key={item.id}
                      item={item}
                      quantity={qty}
                      onAdd={() => handleAdd(item)}
                      onIncrement={() => updateQuantity(item.id, qty + 1)}
                      onDecrement={() => updateQuantity(item.id, qty - 1)}
                    />
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}

      <Toast
        message={toastMessage}
        onDismiss={() => setToastMessage('')}
      />
    </AppShell>
  )
}
