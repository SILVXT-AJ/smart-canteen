# Smart Canteen — Admin Panel, Live Orders (SSE) & Polish Design

**Date:** 2026-12-04  
**Status:** Proposed (awaiting review before writing implementation plan)

---

## 1. Context & Goal

Smart Canteen's student flow (`Auth/Guest → Menu → Cart → My Orders → Cancel`) is running on local SQLite (`data/canteen.db`) + zero-dependency Node HTTP (`server/index.js`) + React/Vite (`src/`). However, `src/pages/admin/AdminOrders.jsx` and `src/pages/admin/AdminMenu.jsx` are still PRD placeholders, live status updates rely solely on 15-second polling, and `GEMINI.md` still marks the admin side out of scope.

This design completes the remaining PRD sessions (Sessions 5, 7, 8, 9, and 10) cleanly within the existing zero-dependency local SQLite architecture and Brioche/Surface/Flame/Heat/Mustard/Orange visual system.

---

## 2. Architecture Overview

```text
Student / Admin Browser (React + Vite :5173)
  │  fetch('/api/...') + EventSource('/api/orders/stream')
  ▼  [Vite dev proxy -> http://127.0.0.1:3001, same-origin HttpOnly cookie]
Node API Server (server/index.js :3001)
  ├─ Public/Student routes: /api/auth/*, /api/menu*, /api/orders*
  ├─ Role-gated Admin routes (role === 'admin'): /api/admin/menu*, /api/admin/orders*
  ├─ SSE stream: GET /api/orders/stream (in-memory userId + admin subscriber registry)
  ▼
SQLite Database (data/canteen.db) + CLI tool (server/promote-admin.js)
```

### Key Constraints
- **Zero new npm runtime dependencies:** Uses built-in `node:http`, `node:crypto`, `node:sqlite`, and browser-native `EventSource`.
- **No schema changes required:** Existing `profiles`, `menu_items`, `orders`, and `order_items` tables in `sqlite/schema.sql` already include `profiles.role IN ('student', 'admin')`, `orders.status`, `orders.updated_at`, and `order_items.menu_item_id REFERENCES menu_items(id) ON DELETE SET NULL`.
- **No auto-retries on mutations:** Create/update/delete dish and order status transitions disable controls while running and report friendly errors via `getFriendlyError()`.
- **Approved design tokens only:** Zero hard-coded hex values in JSX, flat surfaces, and static dish imagery.

---

## 3. Admin Provisioning & Role Security

1. **Signup & Guest Lock Unchanged:** `POST /api/auth/signup` and `POST /api/auth/guest` always force `role = 'student'`.
2. **Server Role Guard (`requireAdmin`):** Every `/api/admin/*` route checks `authUser` (returning `401` if unauthenticated) and verifies `authUser.role === 'admin'` (returning `403 { error: 'Admin access required' }` otherwise).
3. **CLI Promote Script (`server/promote-admin.js` / `npm run admin:promote -- <email>`):**
   - Accepts `<email>` (and optional `--db <path>` for testing), normalizes to lowercase, updates `UPDATE profiles SET role = 'admin' WHERE email = ?`, and prints confirmation (or exits `1` if missing/not found).
4. **Local Demo Admin Seeding (`server/db.js`):**
   - When `NODE_ENV !== 'production'` and `SEED_DEMO_ADMIN !== 'false'`, `createDb()` checks if any `role = 'admin'` row exists; if none exists, it seeds one demo staff account (`admin@canteen.local` / `admin1234`, `full_name = 'Canteen Staff'`, `scryptSync` hashed) so lab evaluators can test immediately without manual SQL.
   - Documented clearly in `README.md` / `setup.md` as local demo credentials only.

---

## 4. Backend API Additions (`server/index.js`)

### Admin Menu Endpoints
| Endpoint | Auth | Behavior |
| :--- | :--- | :--- |
| `POST /api/admin/menu` | Admin (`403` if student) | Validates `name` (1..80 chars), `description` (0..300 chars), `price` (finite `>= 0`), `category` (1..40 chars, default `'General'`), `image_url` (`null` or `/images/...` or `https://...`), `is_veg` (boolean), `is_available` (boolean). Inserts row and returns `201` with mapped menu item. |
| `PATCH /api/admin/menu/:id` | Admin | Validates provided fields (same rules as create) and updates `menu_items`. Returns `404` if item ID does not exist, or `200` with updated mapped menu item. |
| `DELETE /api/admin/menu/:id` | Admin | Deletes from `menu_items` (`order_items.menu_item_id` becomes `NULL` via `ON DELETE SET NULL`, preserving order history). Returns `404` if missing, `200 { ok: true }` on success. |

### Admin Order Endpoints
Allowed status transitions (`ALLOWED_ADMIN_TRANSITIONS`):
- `pending` → `preparing` | `cancelled`
- `preparing` → `ready` | `cancelled`
- `ready` → `completed`
- `completed`, `cancelled` → *(terminal; no transitions allowed)*

| Endpoint | Auth | Behavior |
| :--- | :--- | :--- |
| `GET /api/admin/orders` | Admin | Returns all orders newest-first (`created_at DESC, order_number DESC`), optional `?status=` filter, joined with `profiles` (`customer_name`, `customer_email`) and nested `order_items`. |
| `PATCH /api/admin/orders/:id/status` | Admin | Validates `{ status }` against `ALLOWED_ADMIN_TRANSITIONS` inside an atomic check (`404` if order missing, `400 { error: 'Invalid status transition' }` if disallowed), updates `status` + `updated_at`, emits SSE `order-updated`, returns `200 { id, status, updated_at }`. |

### Live Order Stream (`GET /api/orders/stream`)
- **Auth:** Any signed-in user (`401` if unauthenticated).
- **Transport:** `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache`, `Connection: keep-alive`, initial `: connected\n\n`, and `25s` keepalive comments (`timer.unref()` so test runners exit cleanly).
- **Delivery:** When `POST /api/orders`, `POST /api/orders/:id/cancel`, or `PATCH /api/admin/orders/:id/status` commits, the server sends `event: order-updated` with JSON `{ orderId, status }` to all connected `admin` subscribers plus any connected subscriber matching the order's `user_id` (students never receive other students' events).

---

## 5. Frontend Architecture & UI (`src/`)

1. **API Client (`src/lib/api/admin.js`, `src/lib/errors.js`):**
   - `getAdminOrders(status)`, `updateOrderStatus(orderId, status)`, `createMenuItem(payload)`, `updateMenuItem(id, payload)`, `deleteMenuItem(id)`.
   - Extend `getFriendlyError()` for `403` (`'Admin access is required.'`), `'Menu item not found'`, and `'Invalid status transition'`.
2. **Role Routing & Navigation (`src/App.jsx`, `src/pages/Login.jsx`, `src/components/Sidebar.jsx`, `src/components/BottomNav.jsx`):**
   - Add `<AdminRoute>` guard in `App.jsx`: shows calm loading skeleton while `authLoading`, redirects unauthenticated users to `/login`, and redirects non-admins to `/`.
   - `Login.jsx` redirects signed-in `admin` users to `/admin/orders` (students continue going to `/`).
   - `Sidebar.jsx` renders an `"Admin"` nav group (`Orders Queue` → `/admin/orders`, `Manage Menu` → `/admin/menu`) only when `user?.role === 'admin'`. `BottomNav.jsx` includes admin tabs when `user?.role === 'admin'` (or shows role-appropriate tabs cleanly without exceeding mobile layout width).
3. **Admin Orders Page (`src/pages/admin/AdminOrders.jsx`):**
   - Uses `AppShell` (`title="Orders Queue"`), status filter chips (`All`, `pending`, `preparing`, `ready`, `completed`, `cancelled`), manual `Refresh` button, and live `EventSource('/api/orders/stream')` subscription with 15s polling fallback.
   - Each card displays `#order_number`, relative/formatted timestamp, customer name/email, optional note, line items, total, `StatusBadge`, and explicit single-step action buttons (`Start preparing`, `Mark ready`, `Complete`, `Cancel`) disabled per-order while submitting.
4. **Admin Menu Page (`src/pages/admin/AdminMenu.jsx`):**
   - Uses `AppShell` (`title="Manage Menu"`), `"Add dish"` inline form panel, dish cards/rows with `VegIndicator`, `formatRupees(price)`, category badge, one-click `Available / Sold out` toggle, inline `Edit` form, and two-step inline delete (`Delete` → `Confirm delete` / `Cancel`, no `window.confirm`).
5. **Student Live Orders (`src/pages/MyOrders.jsx`):**
   - Subscribe to `EventSource('/api/orders/stream')` while signed in; on `order-updated`, trigger `getMyOrders()` refresh immediately while keeping the existing 15s polling interval as fallback if SSE disconnects.

---

## 6. Polish, Documentation & Hygiene

- **Dish Imagery:** Generate static images for `Filter Coffee` and `Lemon Mint Cooler` into `public/images/menu/` and wire them in `sqlite/seed.sql` (if image-generation quota blocks either, keep the existing static Brioche + `Utensils` fallback cleanly).
- **Documentation (`GEMINI.md`, `README.md`, `setup.md`):**
  - Update `GEMINI.md` Scope Guard (`§3 Rule 4`), API schemas (`§2`), and Maintenance Log (`§4`) to include the Admin flows and SSE stream.
  - Document `npm run admin:promote -- <email>` and local demo admin usage in `README.md` / `setup.md`.
- **Repo Hygiene:** Finish cleanup of the merged temp-signin worktree (`.worktrees/feat-temp-signin`) and `feat/temp-signin` branch upon user confirmation.

---

## 7. Verification Strategy

1. **Automated API + CLI Tests (`npm test`):**
   - Role guard tests (`student` gets `403` on `/api/admin/*`; unauthenticated gets `401`).
   - Admin menu CRUD validation (`400` on negative price / bad `image_url`), update, and delete preserving historical `order_items`.
   - Admin order status transition tests (`pending -> preparing -> ready -> completed`, invalid transitions like `completed -> pending` rejected with `400`).
   - SSE `GET /api/orders/stream` integration test verifying admin and owning student receive `order-updated` while another student does not.
   - `server/promote-admin.js` test verifying promotion of a student email and clean error on unknown email.
2. **Lint & Build (`npm run lint && npm run build`):** Zero ESLint errors, clean Vite production bundle, zero hard-coded hex values in JSX.
3. **Live Browser / Dev Verification:** Run `npm run dev`, sign in as `admin@canteen.local`, create/toggle a dish, open a second browser/guest session to place an order, watch it appear live on `/admin/orders`, advance `pending → preparing → ready → completed`, and confirm instant updates on `/orders`.
