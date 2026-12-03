# Task Plan — Smart Canteen Student UI (SQLite Edition)

> **Status:** Complete on branch `feat/sqlite-backend-minimal-ui` — All checks passing; ready to merge/push.

---

## Completed Tasks
- [x] **Task 1 — SQLite Schema & Seed**: `sqlite/schema.sql`, `sqlite/seed.sql`, `server/db.js`
- [x] **Task 2 — Zero-Dependency Node API & Auth**: `server/index.js`, `server/dev.js`, `vite.config.js`, `server/api.test.js` (TDD RED→GREEN)
- [x] **Task 3 — Static Dish Images**: 3 generated photos in `public/images/menu/` (`masala-dosa.jpg`, `veg-fried-rice.jpg`, `paneer-roll.jpg`); remaining 2 beverages use static `Utensils` fallback
- [x] **Task 4 — Frontend Auth & API Layer**: `src/lib/api/client.js`, `menu.js`, `orders.js`, `AuthContext.jsx`, `errors.js`, `src/lib/utils.test.js`
- [x] **Task 5 — Minimal UI Polish**: Static images, flat cards (no hover shadow), flat `Skeleton` blocks (no `animate-pulse`)
- [x] **Task 6 — Cart Page**: `CartLine.jsx`, `CartSummary.jsx`, `Cart.jsx`, `src/lib/cart.js`, `src/lib/cart.test.js`
- [x] **Task 7 — My Orders & Cancel**: `StatusBadge.jsx`, `OrderCard.jsx`, `MyOrders.jsx` (newest first, pending-only cancel, manual refresh + 15s active polling)
- [x] **Task 8 — Documentation & ADRs**: `docs/decisions/ADR-001-sqlite-over-cloud-supabase.md`, `gemini.md`, `setup.md`, `findings.md`, `progress.md`, `.github/workflows/ci.yml`
- [x] **Task 9 — Final Verification & Whole-Branch Review**: Whole-branch review passed after fixing Important cart-cap and stale-item checkout findings (`7/7` tests, lint, build green).
