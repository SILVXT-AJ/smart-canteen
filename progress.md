# Progress Log

## 2026-11-25 — Prior Frontend Foundation & Migration Hardening
- Configured Brioche/Surface/Flame/Heat/Mustard/Orange tokens in `src/index.css` & `index.html`.
- Implemented `AuthContext`, `CartContext`, `AppShell`, `Sidebar`, `TopBar`, `BottomNav`, `Toast`, `Menu.jsx` (initial table query), and `src/components/ui/*`.
- Created and hardened `supabase/migrations/20261125000001_student_rpcs_and_is_veg.sql`; owner executed `schema.sql`, migration, and `seed.sql` in Supabase.

## 2026-11-25 — Phase 2 Link Check & Build Step A (Auth)
- Ran Phase 2 read-only Supabase link check:
  - Auth endpoint (`getSession()`): **OK**.
  - PostgREST tables/RPCs returned `PGRST205` / `PGRST202` (stale schema cache; documented `NOTIFY pgrst, 'reload schema';` fix for owner).
- Implemented **Build Step A (Auth)**:
  - Created `src/lib/errors.js` (`getFriendlyAuthError`) for user-friendly Auth and offline messages.
  - Restyled and wired `src/pages/Login.jsx` and `src/pages/Signup.jsx` to `AuthContext` (`signIn`, `signUp`), Brioche/Flame/Heat tokens, `44px` touch targets, accessible labels, `2px` `heat` focus rings, password visibility toggle, and `/` redirect.
- Verified with `npm run build`, `npx eslint src`, and hard-coded hex check.

## 2026-11-25 — Documentation & Code Quality Improvements
- Created comprehensive lab & developer handbook `setup.md` (software, packages, `.env`, SQL migration order, MCP/skills, implemented inventory, ADRs, and shared lab PC hygiene).
- Refactored duplicate UI markup into reusable `BrandMark.jsx` and `PasswordInput.jsx` components.
- Added JSDoc annotations and `rpc('get_popular_items')` integration in `src/lib/api/menu.js`.
- Added `getFriendlyError` in `src/lib/errors.js` and wired `Menu.jsx` to translate network/RPC errors without leaking raw DB messages.
