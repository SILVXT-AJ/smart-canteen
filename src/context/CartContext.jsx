import { createContext } from 'react'

const CartContext = createContext(null)

/** Placeholder provider for cart state (implemented in Session 6). */
export function CartProvider({ children }) {
  return <CartContext.Provider value={null}>{children}</CartContext.Provider>
}
