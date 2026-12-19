# Smart Canteen — Student Frontend Reference

Showcase architecture and API reference for the **3 student ordering pages** (`Menu`, `Cart`, `My Orders`), state contexts, and UI design tokens.

---

## 1. Frontend Architecture & Data Flow

```text
Pages (Menu, Cart, MyOrders)
  │
  ├──► Components (AppShell, MenuCard, CartLine, OrderCard, StatusBadge)
  │
  └──► Contexts (AuthContext, CartContext)
         │
         └──► Data API (src/lib/api/{client,menu,orders}.js) ──► fetch('/api/...')
```

- **Strict Layering**: Pages orchestrate state; components remain stateless/presentational and never call `fetch` directly.
- **Design Tokens ([src/index.css](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/index.css))**: `brioche` (`#F6F0E6`), `surface` (`#FFFFFF`), `flame` (`#651A19`), `heat` (`#CA3732`, hover `#B8312C`), `mustard` (`#F2BC45`), `orange` (`#E5883C`). Zero hard-coded hex values inside JSX; zero image animations; `44px` minimum touch targets.

---

## 2. Shared State & Frontend API Contracts

### `CartContext` ([CartContext.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/context/CartContext.jsx), [cart.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/cart.js))
- Persists `[{ menu_item_id, quantity }]` in `localStorage` (`smart_canteen_cart_v1`), capped at `MAX_ITEM_QUANTITY = 20`.
- `buildCheckoutLines(storedItems, menuItems)` joins live prices for display and drops stale IDs missing from the active menu.

### Frontend API Layer ([menu.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/api/menu.js), [orders.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/api/orders.js))

| Function | Request | Output | Error Behavior |
| :--- | :--- | :--- | :--- |
| `getMenuItems()` | `GET /api/menu` | `MenuItem[]` | Skeleton + `ErrorState` with manual Retry |
| `getPopularItems({ days, limit })` | `GET /api/menu/popular` | `(MenuItem & { times_ordered })[]` | Returns `[]` if `401`; strip hides when empty |
| `placeOrder({ items, note })` | `POST /api/orders` | `orderId` (`uuid`) | Disables button; **never auto-retries**; keeps cart |
| `getMyOrders()` | `GET /api/orders` | `Order[]` (newest first) | Skeleton + `ErrorState` with manual Retry |
| `cancelOrder(orderId)` | `POST /api/orders/:id/cancel` | `void` | Disables button; **never auto-retries** |

---

## 3. The 3 Student Ordering Pages

### Page 1: Menu (`/` — [Menu.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Menu.jsx))
- **Purpose**: Browse dishes, search by name as you type, filter by category chip, and manage cart quantities inline.
- **Components**: [SearchInput.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/SearchInput.jsx), [CategoryChips.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/CategoryChips.jsx), [PopularCard.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/PopularCard.jsx), [MenuCard.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/MenuCard.jsx), [QuantityStepper.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/QuantityStepper.jsx), [VegIndicator.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/VegIndicator.jsx).
- **States**: Flat `Skeleton` grid on load, `EmptyState` for no matches / signed-out state, `ErrorState` on offline/failure, `Toast` feedback on add.

### Page 2: Cart (`/cart` — [Cart.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Cart.jsx))
- **Purpose**: Review cart lines with live prices, attach an optional kitchen note (`max 200 chars`), and place the order.
- **Components**: [CartLine.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/CartLine.jsx), [CartSummary.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/CartSummary.jsx).
- **Checkout Flow**: `placeOrder()` → on success clears `localStorage` cart and navigates to `/orders` with confirmation toast; on failure displays friendly alert from [errors.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/errors.js) and preserves cart.

### Page 3: My Orders (`/orders` — [MyOrders.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/MyOrders.jsx))
- **Purpose**: Track order status newest-first and cancel `pending` orders.
- **Components**: [OrderCard.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/OrderCard.jsx), [StatusBadge.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/StatusBadge.jsx) (`pending`, `preparing`, `ready`, `completed`, `cancelled`).
- **Update Strategy**: Manual `Refresh` button plus 15s polling while active orders (`pending`, `preparing`, `ready`) remain open.

---

## 4. Related Frontend ADRs

- [ADR-002: ID-Only Browser Cart & No-Retry Mutations](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/docs/decisions/ADR-002-client-cart-ids-and-no-retry-mutations.md)
