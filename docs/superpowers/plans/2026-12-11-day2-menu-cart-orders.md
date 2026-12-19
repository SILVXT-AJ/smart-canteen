# Smart Canteen — Day 2 Frontend-Only Plan (Menu, Cart & My Orders)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Write and implement **only the frontend** for the 3 student ordering pages — **Menu** (`/`), **Cart** (`/cart`), and **My Orders** (`/orders`) — against the existing `/api/*` endpoints.

**Architecture:** Unidirectional React layers: `src/pages/{Menu,Cart,MyOrders}.jsx` → reusable `src/components/*` inside `AppShell` → `CartContext` / `AuthContext` → `src/lib/api/{menu,orders}.js` (`apiFetch` over `/api/*`). No backend (`server/`, `sqlite/`) edits in this plan.

**Tech Stack:** React 19, Vite 8, React Router v7, Tailwind CSS v4 (`@theme` tokens in `src/index.css`), `lucide-react`, `node:test`.

**Spec:** [2026-12-03-sqlite-backend-and-minimal-ui-design.md](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/docs/superpowers/specs/2026-12-03-sqlite-backend-and-minimal-ui-design.md)

## Global Constraints
- **Frontend only:** Do not modify `server/` or `sqlite/`.
- Zero hard-coded hex values in `src/**/*.{js,jsx}` (use `brioche`, `surface`, `flame`, `heat`, `mustard`, `orange` from `src/index.css`).
- Client `localStorage` (`smart_canteen_cart_v1`) stores `{ menu_item_id, quantity }` only (`1..20`); never trust browser prices.
- `placeOrder` and `cancelOrder` disable buttons while in flight and never auto-retry.
- Minimum `44px` (`min-h-11` / `size-11`) touch targets, `2px` `heat` focus rings, flat cards, zero image animations.

## Review Focus
- **Quantity cap on Menu & Cart:** `addCartItem` and `updateCartItem` clamp to `MAX_ITEM_QUANTITY (20)` and `QuantityStepper` disables `+` at `20`.
- **Stale `localStorage` IDs at checkout:** `buildCheckoutLines` drops missing menu IDs so hidden items never block `Place order`.
- **Duplicate API fetches on cart edits:** `Cart.jsx` tracks `hasCartItems` boolean instead of `items.length` in its `useEffect`.
- **Toast cleanup across route state reset:** `MyOrders.jsx` clears `location.state` via `navigate('/orders', { replace: true, state: null })` without cancelling the toast timer.
- **Friendly offline/server error text:** All 3 pages translate failures via `getFriendlyError` without exposing raw server internals.

---

## What to Write in Your Lab Note (Frontend Only — 3 Pages)

1. **Shell (`AppShell`)**: `Sidebar` (desktop 240px) + sticky `TopBar` + mobile `BottomNav` (`Menu / Cart / Orders`).
2. **Page 1 — Menu (`/`)**: `getMenuItems()`, `SearchInput`, `CategoryChips`, `MenuCard` (static image, veg dot, `₹` price, `Add` → `QuantityStepper`, sold-out guard).
3. **Page 2 — Cart (`/cart`)**: `CartContext` (`localStorage`), `CartLine`, `CartSummary` (200-char note, `placeOrder()` → clear cart → `/orders`).
4. **Page 3 — My Orders (`/orders`)**: `getMyOrders()`, `OrderCard` (`#order_number`, items, total, `StatusBadge`, `Cancel order` only when `pending` via `cancelOrder()`).

---

### Task 1: Shared Shell, API Clients & Cart Helpers

**Files:**
- Create/Verify: `src/lib/api/menu.js` (`getMenuItems`, `getPopularItems`)
- Create/Verify: `src/lib/api/orders.js` (`placeOrder`, `getMyOrders`, `cancelOrder`)
- Create/Verify: `src/lib/cart.js` (`MAX_ITEM_QUANTITY = 20`, `addCartItem`, `updateCartItem`, `buildCheckoutLines`)
- Create/Verify: `src/context/CartContext.jsx`, `src/context/cart-context.js`
- Create/Verify: `src/components/{AppShell,Sidebar,TopBar,BottomNav,EmptyState,ErrorState,Toast,QuantityStepper,VegIndicator}.jsx`
- Test: `src/lib/cart.test.js`, `src/lib/utils.test.js`

**Interfaces:**
- Consumes: `apiFetch` (`src/lib/api/client.js`), `useAuth` (`src/context/auth-context.js`), `/api/menu`, `/api/orders`.
- Produces: `useCart()`, `AppShell`, `getMenuItems()`, `getPopularItems()`, `placeOrder()`, `getMyOrders()`, `cancelOrder()`.

- [ ] **Step 1: Write unit tests for cart limits, stale ID filtering, `formatRupees`, and `getFriendlyError`**
- [ ] **Step 2: Run `node --test src/lib/cart.test.js src/lib/utils.test.js`** (Expected: FAIL before helpers exist, PASS once implemented)
- [ ] **Step 3: Implement `src/lib/cart.js`, `src/lib/api/{menu,orders}.js`, `CartContext`, and `AppShell` shell components**
- [ ] **Step 4: Re-run `node --test src/lib/cart.test.js src/lib/utils.test.js`** (Expected: 4/4 PASS)
- [ ] **Step 5: Commit frontend foundation**

---

### Task 2: Page 1 — Menu (`src/pages/Menu.jsx`)

**Files:**
- Create/Verify: `src/components/{SearchInput,CategoryChips,PopularCard,MenuCard}.jsx`
- Modify: `src/pages/Menu.jsx`, `src/App.jsx` (`/` route)

**Interfaces:**
- Consumes: `AppShell`, `useCart`, `getMenuItems`, `getPopularItems`, `getFriendlyError`.
- Produces: Live searchable/filterable Menu page on `/`.

- [ ] **Step 1: Implement `SearchInput`, `CategoryChips`, `PopularCard`, `MenuCard`, and `Menu.jsx`** (skeleton loading, empty/error states, cart toast, zero image animations)
- [ ] **Step 2: Run `npm run lint && npm run build`** (Expected: 0 errors)
- [ ] **Step 3: Manual check at `http://localhost:5173/`** (search, category chips, `Add` → `- 1 +` stepper, cart badge)
- [ ] **Step 4: Commit Page 1 (`Menu`)**

---

### Task 3: Page 2 — Cart (`src/pages/Cart.jsx`)

**Files:**
- Create/Verify: `src/components/{CartLine,CartSummary}.jsx`
- Modify: `src/pages/Cart.jsx`, `src/App.jsx` (`/cart` route)

**Interfaces:**
- Consumes: `AppShell`, `useCart`, `getMenuItems`, `buildCheckoutLines`, `placeOrder`, `getFriendlyError`.
- Produces: Checkout screen on `/cart` that clears cart and redirects to `/orders` on success.

- [ ] **Step 1: Implement `CartLine`, `CartSummary` (`maxLength={200}` note, disabled button while submitting), and `Cart.jsx`**
- [ ] **Step 2: Run `npm run lint && npm run build`** (Expected: 0 errors)
- [ ] **Step 3: Manual check at `/cart`** (adjust qty, remove line, place order, verify redirect to `/orders` and empty cart)
- [ ] **Step 4: Commit Page 2 (`Cart`)**

---

### Task 4: Page 3 — My Orders (`src/pages/MyOrders.jsx`)

**Files:**
- Create/Verify: `src/components/{OrderCard,StatusBadge}.jsx`
- Modify: `src/pages/MyOrders.jsx`, `src/App.jsx` (`/orders` route)

**Interfaces:**
- Consumes: `AppShell`, `getMyOrders`, `cancelOrder`, `getFriendlyError`.
- Produces: Newest-first order list on `/orders` with `Cancel order` visible only while `status === 'pending'`.

- [ ] **Step 1: Update `StatusBadge` tokens and implement `OrderCard` + `MyOrders.jsx`** (loading/empty/error states, Refresh button + 15s active-order polling)
- [ ] **Step 2: Run `npm test && npm run lint && npm run build`** (Expected: 7/7 tests pass, 0 lint/build errors)
- [ ] **Step 3: Manual check at `/orders`** (verify `Order #n` pending, click `Cancel order`, confirm status becomes `cancelled`)
- [ ] **Step 4: Commit Page 3 (`MyOrders`)**
