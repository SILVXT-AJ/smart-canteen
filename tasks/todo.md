# Task Checklist: Admin Panel, Live Orders (SSE) & Polish

---

## Task 1: Demo Admin Seeding & `promote-admin` CLI
**Description:** Update `server/db.js` to seed a local demo admin (`admin@canteen.local` / `admin1234`, `scryptSync` hashed) when no admin exists (`NODE_ENV !== 'production'` and `SEED_DEMO_ADMIN !== 'false'`), and create `server/promote-admin.js` (`npm run admin:promote -- <email>`).
**Acceptance criteria:**
- [x] `createDb()` creates `admin@canteen.local` (`role = 'admin'`) when zero admins exist (unless `SEED_DEMO_ADMIN === 'false'` or `NODE_ENV === 'production'`)
- [x] `promoteAdmin(db, email)` promotes an existing email (case-insensitive) to `'admin'` and fails cleanly when missing
**Verification:**
- [x] `npm test` passes (with new `promote-admin` + demo admin test)
**Dependencies:** None
**Files likely touched:** `server/db.js`, `server/promote-admin.js`, `package.json`, `server/api.test.js`

---

## Task 2: Admin Role Guard & Menu CRUD API
**Description:** Add `requireAdmin`, `POST /api/admin/menu`, `PATCH /api/admin/menu/:id`, and `DELETE /api/admin/menu/:id` to `server/index.js` with full field validation and `401`/`403`/`404` handling.
**Acceptance criteria:**
- [x] Student tokens receive `403` on `/api/admin/*`; unauthenticated requests receive `401`
- [x] Admin can create, partially update (including `is_available`), and delete dishes while preserving historical `order_items`
**Verification:**
- [x] `npm test` passes (RED→GREEN in `server/api.test.js`)
**Dependencies:** Task 1
**Files likely touched:** `server/index.js`, `server/api.test.js`

---

## Task 3: Admin Orders Queue, Transitions & SSE Stream
**Description:** Add `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` (enforcing `ALLOWED_ADMIN_TRANSITIONS`), and `GET /api/orders/stream` (SSE `order-updated` scoped to `admin` + owning `user_id`) in `server/index.js`.
**Acceptance criteria:**
- [x] `PATCH /api/admin/orders/:id/status` enforces valid transitions and rejects invalid ones with `400`
- [x] `GET /api/orders/stream` emits `order-updated` to admins and the owning student only, never other students
**Verification:**
- [x] `npm test` passes (RED→GREEN in `server/api.test.js`)
**Dependencies:** Task 2
**Files likely touched:** `server/index.js`, `server/api.test.js`

## Checkpoint: Backend & CLI Verified
- [x] `npm test` passes all tests cleanly

---

## Task 4: Frontend Admin API, Error Mapping, Role Routing & Navigation
**Description:** Create `src/lib/api/admin.js`, add `403`/admin error mappings in `src/lib/errors.js`, add `<AdminRoute>` in `src/App.jsx`, redirect admins to `/admin/orders` in `src/pages/Login.jsx`, and show admin links in `Sidebar.jsx` & `BottomNav.jsx`.
**Acceptance criteria:**
- [x] Non-admins visiting `/admin/*` redirect to `/`; signed-out users redirect to `/login`
- [x] Admin navigation links render only when `user?.role === 'admin'`
**Verification:**
- [x] `npm run lint && npm run build && npm test` pass
**Dependencies:** Task 3
**Files likely touched:** `src/lib/api/admin.js`, `src/lib/errors.js`, `src/App.jsx`, `src/pages/Login.jsx`, `src/components/Sidebar.jsx`, `src/components/BottomNav.jsx`, `src/components/AppShell.jsx`, `src/lib/utils.test.js`

---

## Task 5: `AdminOrders.jsx` Live Queue Page
**Description:** Replace `src/pages/admin/AdminOrders.jsx` placeholder with a focused live order queue (`AdminOrderCard.jsx`) featuring status filter tabs, SSE live updates + 15s polling fallback, connection indicator, and single-step transition buttons.
**Acceptance criteria:**
- [x] Staff can filter orders by status, see customer/item details, and advance orders (`pending -> preparing -> ready -> completed` or `cancelled`) without auto-retry
- [x] Live SSE connection refreshes orders automatically and falls back cleanly to 15s polling
**Verification:**
- [x] `npm run lint && npm run build` pass
**Dependencies:** Task 4
**Files likely touched:** `src/pages/admin/AdminOrders.jsx`, `src/components/admin/AdminOrderCard.jsx`

---

## Task 6: `AdminMenu.jsx` Menu Management Page
**Description:** Replace `src/pages/admin/AdminMenu.jsx` placeholder with dish management (`DishForm.jsx`) supporting inline create, edit, one-click availability toggle, and two-step delete confirmation.
**Acceptance criteria:**
- [x] Staff can add a dish, edit details, toggle `Available / Sold out`, and confirm delete without browser popups
- [x] Zero hard-coded hex colors; accessible labels, focus states, and skeleton/empty/error states included
**Verification:**
- [x] `npm run lint && npm run build` pass
**Dependencies:** Task 4
**Files likely touched:** `src/pages/admin/AdminMenu.jsx`, `src/components/admin/DishForm.jsx`

---

## Task 7: Student Live Order Updates (`MyOrders.jsx`)
**Description:** Connect `src/pages/MyOrders.jsx` to `EventSource('/api/orders/stream')` so status updates from the canteen queue reflect immediately on the student's screen while retaining 15s polling fallback.
**Acceptance criteria:**
- [x] `MyOrders` refreshes immediately on `order-updated` SSE events and cleans up `EventSource` on unmount
**Verification:**
- [x] `npm run lint && npm run build` pass
**Dependencies:** Task 3
**Files likely touched:** `src/pages/MyOrders.jsx`

---

## Task 8: Polish, Docs & End-to-End Verification
**Description:** Generate/check static images for `Filter Coffee` and `Lemon Mint Cooler`, update `GEMINI.md`, `setup.md`, and `README.md`, and verify the full stack with `npm test`, `npm run lint`, `npm run build`, and live API/dev checks.
**Acceptance criteria:**
- [x] `GEMINI.md`, `setup.md`, and `README.md` reflect admin routes, SSE stream, demo admin, and `npm run admin:promote`
- [x] `npm test`, `npm run lint`, and `npm run build` all pass with 0 errors
**Verification:**
- [x] `npm test && npm run lint && npm run build`
- [x] Restart dev server (`npm run dev`) and verify live endpoints
**Dependencies:** Task 5, Task 6, Task 7
**Files likely touched:** `sqlite/seed.sql`, `public/images/menu/*`, `GEMINI.md`, `setup.md`, `README.md`
