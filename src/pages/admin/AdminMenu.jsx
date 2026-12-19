import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, Plus, RefreshCw, UtensilsCrossed } from 'lucide-react'
import AppShell from '../../components/AppShell'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'
import Toast from '../../components/Toast'
import AdminMenuCard from '../../components/admin/AdminMenuCard'
import DishForm from '../../components/admin/DishForm'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import { useAuth } from '../../context/auth-context'
import { createMenuItem, deleteMenuItem, updateMenuItem } from '../../lib/api/admin'
import { getMenuItems } from '../../lib/api/menu'
import { getFriendlyError } from '../../lib/errors'

function AdminMenuSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading menu items">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="flex flex-col overflow-hidden rounded-2xl border border-flame/10 bg-surface">
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="flex flex-col gap-3 p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function AdminMenu() {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null

  const [items, setItems] = useState([])
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [busyId, setBusyId] = useState(null)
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

  const loadMenu = useCallback(() => {
    if (!userId) return
    setIsRefreshing(true)
    setLoadError('')
    getMenuItems()
      .then((data) => {
        setItems(data)
        setLoadedUserId(userId)
      })
      .catch((err) => {
        setLoadError(getFriendlyError(err, 'Could not load menu items. Try again.'))
        setLoadedUserId(userId)
      })
      .finally(() => setIsRefreshing(false))
  }, [userId])

  useEffect(() => {
    if (authLoading || !userId) return undefined
    let active = true

    getMenuItems()
      .then((data) => {
        if (!active) return
        setItems(data)
        setLoadError('')
        setLoadedUserId(userId)
      })
      .catch((err) => {
        if (!active) return
        setLoadError(getFriendlyError(err, 'Could not load menu items. Try again.'))
        setLoadedUserId(userId)
      })

    return () => {
      active = false
    }
  }, [authLoading, userId])

  function openCreateForm() {
    setEditingItem(null)
    setActionError('')
    setFormOpen(true)
  }

  function openEditForm(item) {
    setEditingItem(item)
    setActionError('')
    setFormOpen(true)
  }

  async function handleFormSubmit(payload) {
    if (formSubmitting) return
    setFormSubmitting(true)
    setActionError('')

    try {
      if (editingItem) {
        const updated = await updateMenuItem(editingItem.id, payload)
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
        showToast(`Saved ${updated.name}`)
      } else {
        const created = await createMenuItem(payload)
        setItems((prev) => [...prev, created])
        showToast(`Added ${created.name}`)
      }
      setFormOpen(false)
      setEditingItem(null)
    } catch (err) {
      setActionError(getFriendlyError(err, 'Could not save this dish. Try again.'))
    } finally {
      setFormSubmitting(false)
    }
  }

  async function handleToggleAvailability(item) {
    if (busyId) return
    setBusyId(item.id)
    setActionError('')

    try {
      const updated = await updateMenuItem(item.id, { is_available: !item.is_available })
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
      showToast(
        updated.is_available
          ? `${updated.name} marked available`
          : `${updated.name} marked sold out`,
      )
    } catch (err) {
      setActionError(getFriendlyError(err, 'Could not update dish availability.'))
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(itemId) {
    if (busyId) return
    setBusyId(itemId)
    setActionError('')

    try {
      await deleteMenuItem(itemId)
      setItems((prev) => prev.filter((it) => it.id !== itemId))
      showToast('Dish deleted')
    } catch (err) {
      setActionError(getFriendlyError(err, 'Could not delete dish. Try again.'))
    } finally {
      setBusyId(null)
    }
  }

  const isLoading = authLoading || (Boolean(userId) && loadedUserId !== userId)

  return (
    <AppShell title="Manage Menu">
      {isLoading ? (
        <AdminMenuSkeleton />
      ) : loadError ? (
        <ErrorState title="Could not load menu" message={loadError} onRetry={loadMenu} />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-flame/72">
              {items.length} {items.length === 1 ? 'dish' : 'dishes'} on menu
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isRefreshing}
                onClick={loadMenu}
              >
                <RefreshCw data-icon="inline-start" aria-hidden="true" />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </Button>
              <Button size="sm" onClick={openCreateForm}>
                <Plus data-icon="inline-start" aria-hidden="true" />
                Add dish
              </Button>
            </div>
          </div>

          {formOpen && (
            <DishForm
              key={editingItem?.id ?? 'new'}
              initialDish={editingItem}
              submitting={formSubmitting}
              error={actionError}
              onSubmit={handleFormSubmit}
              onCancel={() => {
                setFormOpen(false)
                setEditingItem(null)
                setActionError('')
              }}
            />
          )}

          {actionError && !formOpen && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-heat/25 bg-heat-tint px-4 py-3 text-sm text-flame"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-heat" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
          )}

          {items.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No menu items yet"
              description="Add your first dish so students can browse and order."
              actionLabel="Add dish"
              onAction={openCreateForm}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <AdminMenuCard
                  key={item.id}
                  item={item}
                  busy={busyId === item.id}
                  onToggleAvailability={handleToggleAvailability}
                  onEdit={openEditForm}
                  onDelete={handleDelete}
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
