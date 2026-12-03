export const MAX_ITEM_QUANTITY = 20

/**
 * Adds one unit of a menu item to the cart, clamped to MAX_ITEM_QUANTITY.
 */
export function addCartItem(items, menuItemId) {
  if (!menuItemId) return items
  const existing = items.find((line) => line.menu_item_id === menuItemId)
  if (existing) {
    return items.map((line) =>
      line.menu_item_id === menuItemId
        ? { ...line, quantity: Math.min(line.quantity + 1, MAX_ITEM_QUANTITY) }
        : line,
    )
  }
  return [...items, { menu_item_id: menuItemId, quantity: 1 }]
}

/**
 * Updates a menu item's cart quantity (removes on <= 0, caps at MAX_ITEM_QUANTITY).
 */
export function updateCartItem(items, menuItemId, nextQuantity) {
  if (!Number.isInteger(nextQuantity) || nextQuantity <= 0) {
    return items.filter((line) => line.menu_item_id !== menuItemId)
  }
  const clamped = Math.min(nextQuantity, MAX_ITEM_QUANTITY)
  const exists = items.some((line) => line.menu_item_id === menuItemId)
  if (!exists) {
    return [...items, { menu_item_id: menuItemId, quantity: clamped }]
  }
  return items.map((line) =>
    line.menu_item_id === menuItemId ? { ...line, quantity: clamped } : line,
  )
}

/**
 * Joins stored cart entries against live menu items, dropping stale IDs.
 */
export function buildCheckoutLines(storedItems, menuItems) {
  const menuById = new Map(menuItems.map((item) => [item.id, item]))
  const lines = storedItems
    .map((line) => {
      const item = menuById.get(line.menu_item_id)
      if (!item) return null
      return {
        menu_item_id: line.menu_item_id,
        quantity: Math.min(line.quantity, MAX_ITEM_QUANTITY),
        item,
      }
    })
    .filter(Boolean)

  const checkoutItems = lines.map(({ menu_item_id, quantity }) => ({
    menu_item_id,
    quantity,
  }))
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0)
  const estimatedTotal = lines.reduce(
    (sum, line) => sum + Number(line.item.price) * line.quantity,
    0,
  )

  return { lines, checkoutItems, itemCount, estimatedTotal }
}
