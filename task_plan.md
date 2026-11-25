# Task Plan — Smart Canteen Student UI (B.L.A.S.T. Blueprint)

> **Current Gate:** SQL Migration Hardened — **Waiting for owner to run the 3 SQL files in Supabase Dashboard (`jspukvilutvpuytbbugj`) and confirm verification checks.**

---

## 🟢 Protocol 0 & Phase 1: Blueprint
- [x] Initialize `task_plan.md`, `findings.md`, `progress.md`, `gemini.md`
- [x] Collect Phase 1 Discovery answers & lock JSON Data Schemas in `gemini.md`
- [x] Verify `.env` project URL (`jspukvilutvpuytbbugj.supabase.co`) & probe remote schema/RPC state
- [x] Harden `supabase/migrations/20261125000001_student_rpcs_and_is_veg.sql` (qty `1..20`, drop direct `INSERT` policies on `orders` & `order_items`, `search_path = public`, `revoke from public`, `grant to authenticated`)
- [x] Standardize Menu home route to `/` across router, sidebar, bottom nav, and top bar
- [x] **Owner Action**: Run `supabase/schema.sql`, `supabase/migrations/20261125000001_student_rpcs_and_is_veg.sql`, and `supabase/seed.sql` in Supabase SQL Editor and verify checks

---

## ⚡ Phase 2: Link (Connectivity Verification)
- [x] Run read-only Supabase connection check (`Auth: OK`; PostgREST returned `PGRST205`/`PGRST202` stale schema cache — owner to run `NOTIFY pgrst, 'reload schema';`)

---

## ⚙️ Phase 3 & ✨ Phase 4: Student Flow Build Order (One Step at a Time)
> Earlier scaffolded work already includes `AppShell`, design tokens (`src/index.css`), `AuthContext`, `CartContext`, and `Menu.jsx` (using direct table query). Steps below follow the approved build order with `/` as the canonical Menu route:

- [x] **Build Step A — Auth (`Login.jsx`, `Signup.jsx`)**
  - Restyle `Login.jsx` & `Signup.jsx` to Brioche/Flame/Heat tokens.
  - Wire to `AuthContext` (`signIn`, `signUp`) with friendly error mapping, loading/disabled submit state, and redirect to `/`.
  - Stop for approval + verification checklist.
- [ ] **Build Step B — Menu (`src/lib/api/menu.js`, `Menu.jsx`, `PopularCard.jsx`)**
  - Update `getPopularItems()` in `src/lib/api/menu.js` to call `supabase.rpc('get_popular_items', { p_days: 7, p_limit: 8 })`.
  - Add offline/network error message handling and verify Menu against live Supabase data.
  - Stop for approval + verification checklist.
- [ ] **Build Step C — Cart (`src/lib/api/orders.js`, `CartLine.jsx`, `CartSummary.jsx`, `Cart.jsx`)**
  - Implement `placeOrder({ items, note })` calling `supabase.rpc('place_order', { p_items, p_note })` (no auto-retry, button disabled while pending).
  - Build `CartLine`, `CartSummary` (max 200-char note), empty cart CTA, error retention, and success redirect to `/orders`.
  - Stop for approval + verification checklist.
- [ ] **Build Step D1 — My Orders & Cancel (`src/lib/api/orders.js`, `StatusBadge.jsx`, `OrderCard.jsx`, `MyOrders.jsx`)**
  - Implement `getMyOrders()` (newest first, joined `order_items`) and `cancelOrder(orderId)` calling `supabase.rpc('cancel_order', { p_order_id })` (no auto-retry).
  - Update `StatusBadge.jsx` to Brioche/Mustard/Orange/Muted-Green/Heat tokens.
  - Build `OrderCard` (`#order_number`, timestamp, items summary, total, `StatusBadge`, `Cancel` button only when `pending`).
  - Stop for approval + verification checklist.
- [ ] **Build Step D2 — Live Order Updates (Realtime)**
  - Add Supabase Realtime subscription to `MyOrders` cleanly as its own mini-step so updates and errors are easy to trace.
  - Stop for approval + verification checklist.

---

## 🛰️ Phase 5: Trigger & End-to-End Verification
- [ ] Verify complete flow end to end: `Sign up / Log in -> Browse & Search Menu -> Add to Cart -> Place Order -> View Pending Order -> Cancel Pending Order`
- [ ] Finalize Maintenance Log in `gemini.md`
