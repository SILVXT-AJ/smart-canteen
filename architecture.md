# Smart Canteen Management System — Architecture

Owner: Silvest Arockia Joshua R (BCA, 2026-2027)
Stage: Initial Setup Foundation (Sessions 1 & 2)

## 1. Tech Stack

- **Frontend:** React 19 (Vite 8), React Router (`react-router-dom`), Tailwind CSS v4 (`@tailwindcss/vite`)
- **Backend as a Service:** Supabase (Auth, PostgreSQL, Row Level Security, Realtime)
- **Version Control:** Git and GitHub
- **Tooling:** Node.js 18+ (20+ recommended), npm, VS Code

## 2. Folder Structure

```text
smart-canteen/
├── .env.example              # Empty VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY template
├── docs/
│   └── ui-design-spec.md     # Design-First UI specification
├── supabase/
│   ├── schema.sql            # Enums, tables, triggers, indexes, RLS, Realtime
│   └── seed.sql              # Sample menu_items rows for connection verification
└── src/
    ├── lib/supabase.js       # Single reusable Supabase client + env check
    ├── context/
    │   ├── AuthContext.jsx   # Auth state provider (Session 3)
    │   └── CartContext.jsx   # Cart state provider (Session 6)
    ├── components/
    │   ├── PlaceholderPage.jsx
    │   └── StatusBadge.jsx   # Semantic order status pill
    ├── pages/
    │   ├── Login.jsx
    │   ├── Signup.jsx
    │   ├── Menu.jsx
    │   ├── Cart.jsx
    │   ├── MyOrders.jsx
    │   └── admin/
    │       ├── AdminOrders.jsx
    │       └── AdminMenu.jsx
    ├── App.jsx               # Router + Initial Setup Verification Hub
    ├── index.css             # Tailwind v4 + warm #FAF8F5 & Inter theme tokens
    └── main.jsx
```

## 3. Database Schema Summary

Defined in [supabase/schema.sql](supabase/schema.sql):

- **Enums**
  - `user_role`: `'student' | 'admin'`
  - `order_status`: `'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled'`
- **Tables**
  - `profiles`: `id` (PK -> `auth.users.id`), `full_name`, `role` (default `'student'`), `created_at`
  - `menu_items`: `id`, `name`, `description`, `price`, `category`, `image_url`, `is_available`, `created_at`
  - `orders`: `id`, `order_number` (identity), `user_id` (FK -> `profiles.id`), `status` (default `'pending'`), `total`, `note`, `created_at`, `updated_at`
  - `order_items`: `id`, `order_id` (FK -> `orders.id`), `menu_item_id` (FK -> `menu_items.id`), `item_name`, `unit_price`, `quantity` (snapshots name & price at order time)
- **Triggers & Functions**
  - `handle_new_user()` on `auth.users`: creates `profiles` row with `role` hardcoded to `'student'`.
  - `is_admin()`: `SECURITY DEFINER` helper checking `profiles.role = 'admin'` for `auth.uid()`.
  - `set_orders_updated_at()`: keeps `orders.updated_at` current on updates.
- **Indexes & Realtime**
  - Indexes on `orders(user_id, created_at desc)`, `orders(status)`, `order_items(order_id)`.
  - `orders` table added to `supabase_realtime` publication.

## 4. Security Rules & RLS

1. **Anon key only in frontend:** Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are exposed to Vite. The Supabase `service_role` key is never stored or used in client code.
2. **Secrets never committed:** `.env` and `.env.*` (except `.env.example`) are ignored in `.gitignore`.
3. **Database-enforced roles:** Every signup defaults to `'student'` via `handle_new_user()`. Users cannot set or modify `role` from the frontend. The first admin must be promoted manually in the Supabase SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where id = '<user-uuid>';
   ```
4. **Row Level Security (enabled on all 4 tables):**
   - `profiles`: users read own row; admins read all.
   - `menu_items`: authenticated users read; only admins insert/update/delete.
   - `orders`: students read and insert own orders (`status = 'pending'`); admins read all and update status.
   - `order_items`: students read and insert items belonging to their own orders; admins read all.

## 5. Design System Direction

See [docs/ui-design-spec.md](docs/ui-design-spec.md):
- Font: `Inter`, mobile-first single-column -> 2-column card layout.
- Canvas: `#FAF8F5` warm off-white; Cards: `#FFFFFF` with `stone-200` borders.
- Single primary accent: `emerald-600`.
- Status colors: `pending` amber, `preparing` sky, `ready` emerald, `completed` stone, `cancelled` rose.

## 6. Lab PC Workflow & Constraints

- **Setup on a lab PC:**
  1. Check `node -v` (Node 18+ required, 20+ preferred).
  2. `git clone <repo-url> && cd smart-canteen && npm install`
  3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
  4. Run `npm run dev`.
- **Shared PC hygiene:** Before leaving a lab PC, delete `.env`, sign out of GitHub and Supabase in the browser, and clear any saved browser credentials.
- **Network fallback:** Keep a local copy of the project on a pen drive if the lab network restricts GitHub or Supabase.
