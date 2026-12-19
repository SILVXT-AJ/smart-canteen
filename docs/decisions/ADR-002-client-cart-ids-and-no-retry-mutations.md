# ADR-002: ID-Only Browser Cart & Non-Retrying Order Mutations

## Status
Accepted

## Date
2026-12-11

## Context
Student ordering spans three client screens (`Menu`, `Cart`, `MyOrders`) backed by a local `localStorage` cart (`smart_canteen_cart_v1`). Browser storage can be edited via DevTools and can hold stale dish IDs or outdated prices if menu prices change, while spotty college Wi-Fi can interrupt `POST /api/orders` or `POST /api/orders/:id/cancel`.

## Decision
1. Store only `{ menu_item_id, quantity }` (`1..20`) in `CartContext` / `localStorage`, hydrating display prices from `GET /api/menu` via `buildCheckoutLines()` and letting the server compute authoritative totals.
2. Disable mutation buttons while in flight and **never auto-retry** `placeOrder()` or `cancelOrder()`, offering manual retry via friendly error banners while keeping `localStorage` intact.

## Alternatives Considered

### Store full item objects & prices in `localStorage`
- Pros: Cart renders without fetching `GET /api/menu`.
- Cons: Displays stale prices/availability if the menu updates and invites client-price trust bugs.
- Rejected: Live hydration via `getMenuItems()` keeps totals accurate and drops stale IDs cleanly.

### Automatic exponential-backoff retries on `POST /api/orders`
- Pros: Recovers silently from brief network drops.
- Cons: Risks creating duplicate canteen orders if the server committed the first request before the connection dropped.
- Rejected: Manual retry with preserved cart prevents duplicate charges/orders.

## Consequences
- `Cart.jsx` fetches `GET /api/menu` once when non-empty to hydrate names, availability, and live prices.
- `placeOrder()` and `cancelOrder()` require explicit user re-click on failure; cart data is never lost on network errors.
