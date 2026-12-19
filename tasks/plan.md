# Implementation Plan: Smart Canteen — Admin Panel, Live Orders (SSE) & Polish

**Spec:** [2026-12-04-admin-and-live-orders-design.md](../docs/superpowers/specs/2026-12-04-admin-and-live-orders-design.md)

## Overview
Complete the remaining Smart Canteen PRD sessions (Admin Menu Management, Admin Orders Queue, SSE Live Order Updates, CLI admin promotion + local demo admin seed, dish image polish, and documentation updates) on top of the local SQLite + Node `http` + React/Vite stack.

## Architecture Decisions
- **Zero new dependencies:** Admin APIs and SSE (`GET /api/orders/stream`) use built-in `node:http`, `node:crypto`, `node:sqlite`, and browser `EventSource` via the existing Vite `/api` proxy.
- **No schema migrations:** `sqlite/schema.sql` already includes `profiles.role`, `orders.status`, `orders.updated_at`, and `order_items.menu_item_id ON DELETE SET NULL`.
- **Role enforcement & provisioning:** Public `/api/auth/signup` and `/api/auth/guest` stay locked to `student`; `/api/admin/*` enforces `401`/`403`; `server/promote-admin.js` (`npm run admin:promote -- <email>`) promotes any student; `server/db.js` seeds one demo admin (`admin@canteen.local` / `admin1234`) when no admin exists (`NODE_ENV !== 'production'`, `SEED_DEMO_ADMIN !== 'false'`).
- **Frontend design standards:** Uses only Brioche/Surface/Flame/Heat/Mustard/Orange tokens, flat surfaces, calm skeletons, explicit active-voice CTAs, accessible focus/labels, and zero mutation auto-retries.

## Task List

### Phase 1: Backend Admin Foundation & Live SSE
- [x] **Task 1**: Seed demo admin in `server/db.js` and add `server/promote-admin.js` (`npm run admin:promote`)
- [x] **Task 2**: Add admin role guard + Admin Menu CRUD (`/api/admin/menu*`) in `server/index.js` with TDD
- [x] **Task 3**: Add Admin Orders queue + status transitions (`/api/admin/orders*`) + SSE `/api/orders/stream` in `server/index.js` with TDD

### Checkpoint: Backend & CLI Verified
- [x] `npm test` passes (role guards, menu CRUD, order transitions, SSE scoping, promote-admin CLI)

### Phase 2: Frontend Admin Routing, Navigation & Pages
- [x] **Task 4**: Add `src/lib/api/admin.js`, extend `src/lib/errors.js`, add `<AdminRoute>` + role redirects in `App.jsx` / `Login.jsx`, and role links in `Sidebar.jsx` / `BottomNav.jsx`
- [x] **Task 5**: Build `AdminOrders.jsx` (and `AdminOrderCard.jsx`) with live SSE + 15s polling fallback
- [x] **Task 6**: Build `AdminMenu.jsx` (and `DishForm.jsx`) with inline create/edit, availability toggle, and two-step delete
- [x] **Task 7**: Wire live SSE `EventSource('/api/orders/stream')` into `MyOrders.jsx`

### Phase 3: Polish, Docs & Verification
- [x] **Task 8**: Generate/check remaining dish images (`Filter Coffee`, `Lemon Mint Cooler`), update `GEMINI.md`, `setup.md`, and `README.md`, and run final verification (`npm test`, `npm run lint`, `npm run build`, live server test)
