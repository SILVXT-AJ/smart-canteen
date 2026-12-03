import { useCallback, useEffect, useMemo, useState } from 'react'
import { addCartItem, MAX_ITEM_QUANTITY, updateCartItem } from '../lib/cart'
import { CartContext } from './cart-context'

const STORAGE_KEY = 'smart_canteen_cart_v1'

function readStoredCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (entry) =>
          entry &&
          typeof entry.menu_item_id === 'string' &&
          Number.isInteger(entry.quantity) &&
          entry.quantity > 0,
      )
      .map((entry) => ({
        menu_item_id: entry.menu_item_id,
        quantity: Math.min(entry.quantity, MAX_ITEM_QUANTITY),
      }))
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
    setItems((prev) => addCartItem(prev, menuItemId))
  }, [])

  const updateQuantity = useCallback((menuItemId, nextQuantity) => {
    setItems((prev) => updateCartItem(prev, menuItemId, nextQuantity))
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
