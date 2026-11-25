# Findings — Research, Discoveries & Constraints

## 1. Phase 2 Supabase Link Check (2026-11-25)
- `.env` URL host matches `jspukvilutvpuytbbugj.supabase.co`: **Yes**
- Publishable/anon key present in `.env`: **Yes**
- Supabase Auth (`supabase.auth.getSession()`): **OK**
- PostgREST Data API check:
  - `menu_items` / `profiles`: `PGRST205` (`Could not find the table ... in the schema cache`)
  - `place_order` / `cancel_order` / `get_popular_items`: `PGRST202` (`Could not find the function ... in the schema cache`)
  - **Root Cause & Fix**: PostgREST schema cache is stale after SQL execution (or `public` grants/Data API reload pending). Owner should run `NOTIFY pgrst, 'reload schema';` in the Supabase SQL Editor (or click **Project Settings → Data API → Reload schema cache**).

## 2. Supabase Postgres Security & Best-Practice Findings
- `SECURITY DEFINER` RPCs use `set search_path = public`, explicit `(select auth.uid())` check, `revoke all ... from public, anon`, and `grant execute ... to authenticated`.
- Direct `INSERT` policies on `orders` and `order_items` are dropped so all orders flow through `place_order`.

## 3. Frontend Status
- Menu home route standardized to `/` across `App.jsx`, `Sidebar.jsx`, `BottomNav.jsx`, `TopBar.jsx`, `PlaceholderPage.jsx`, `Login.jsx`, and `Signup.jsx`.
- Build Step A (`Login.jsx`, `Signup.jsx`, `src/lib/errors.js`) complete; Build Step B (`Menu.jsx` + `get_popular_items` RPC), Build Step C (`Cart.jsx`), Build Step D1 (`MyOrders.jsx` + Cancel), and Build Step D2 (Realtime) queued one step at a time.
