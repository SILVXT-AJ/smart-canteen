# Progress Log

## 2026-11-25 — Prior Foundation
- Built Brioche/Flame/Heat design tokens, `AppShell`, `AuthContext`, `CartContext`, `Menu.jsx`, `Login.jsx`, `Signup.jsx`, `setup.md`, and CI workflows.

## 2026-12-03 — SQLite Backend, Minimal UI & Full Student Flow
- **Backend & DB**: Added `sqlite/schema.sql`, `sqlite/seed.sql`, `server/db.js`, `server/index.js`, `server/dev.js`, and `vite.config.js` `/api` proxy. Verified with TDD (`server/api.test.js`: 3/3 passing).
- **Frontend API & Minimal UI**: Swapped `AuthContext` and `src/lib/api/*` to `/api/*`; removed `hover:shadow-sm` and `animate-pulse` from cards/skeletons; added 3 static generated dish images in `public/images/menu/`.
- **Cart & My Orders**: Implemented `CartLine`, `CartSummary`, `Cart.jsx`, `StatusBadge`, `OrderCard`, and `MyOrders.jsx` with pending-only cancel and 15s active-order polling.
- **Docs & ADRs**: Added `docs/decisions/ADR-001-sqlite-over-cloud-supabase.md` and updated `gemini.md`, `setup.md`, `task_plan.md`, `findings.md`, and `.github/workflows/ci.yml` (`node-version: '24'`, `npm test`).
- **Whole-Branch Review Fixes**: Fixed both Important findings via TDD (`src/lib/cart.js`, `src/lib/cart.test.js`) — capped cart quantities at 20 in `CartContext` & `QuantityStepper` and filtered stale `menu_item_id`s from checkout in `Cart.jsx`. Suite `7/7` passing.
