import { useCallback, useEffect, useMemo, useState } from 'react'
import { CartContext } from './cart-context'

const STORAGE_KEY = 'smart_canteen_cart_v1'

function readStoredCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry) =>
        entry &&
        typeof entry.menu_item_id === 'string' &&
        Number.isInteger(entry.quantity) &&
        entry.quantity > 0,
    )
  } catch {
    return []
  }
}

/**
 * Persists cart lines ({ menu_item_id, quantity }) in localStorage.
 * Prices are never stored or trusted in client cart state.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [items])

  const addItem = useCallback((menuItemId) => {
    if (!menuItemId) return
    setItems((prev) => {
      const existing = prev.find((line) => line.menu_item_id === menuItemId)
      if (existing) {
        return prev.map((line) =>
          line.menu_item_id === menuItemId
            ? { ...line, quantity: line.quantity + 1 }
            : line,
        )
      }
      return [...prev, { menu_item_id: menuItemId, quantity: 1 }]
    })
  }, [])

  const updateQuantity = useCallback((menuItemId, nextQuantity) => {
    setItems((prev) => {
      if (!Number.isInteger(nextQuantity) || nextQuantity <= 0) {
        return prev.filter((line) => line.menu_item_id !== menuItemId)
      }
      const exists = prev.some((line) => line.menu_item_id === menuItemId)
      if (!exists) {
        return [...prev, { menu_item_id: menuItemId, quantity: nextQuantity }]
      }
      return prev.map((line) =>
        line.menu_item_id === menuItemId
          ? { ...line, quantity: nextQuantity }
          : line,
      )
    })
  }, [])

  const removeItem = useCallback((menuItemId) => {
    setItems((prev) => prev.filter((line) => line.menu_item_id !== menuItemId))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const getQuantity = useCallback(
    (menuItemId) => items.find((line) => line.menu_item_id === menuItemId)?.quantity ?? 0,
    [items],
  )

  const totalCount = useMemo(
    () => items.reduce((sum, line) => sum + line.quantity, 0),
    [items],
  )

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        getQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}
