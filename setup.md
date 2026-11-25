# Smart Canteen Management System — Complete Setup, Architecture & Lab Guide

This document is the single-source setup handbook for running, developing, and verifying **Smart Canteen** on a fresh lab PC or development laptop. It covers every required software tool, npm package, MCP/skill configuration, Supabase SQL step, implemented component inventory, and architectural decision record (ADR).

---

## 1. Lab PC Quick Start (5-Minute Setup)

Run these commands in PowerShell or Terminal on your lab computer:

```bash
# 1. Verify Node.js (v20+ recommended; verified on v25.8.2) and npm
node -v
npm -v

# 2. Clone the repository (or pull latest if already cloned)
git clone <your-repo-url> smart-canteen
cd smart-canteen

# 3. Install all project dependencies from package-lock.json
npm install

# 4. Create your local .env from .env.example (never commit .env!)
cp .env.example .env
# Then paste your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (publishable key)

# 5. Start the Vite dev server
npm run dev
```

### Commands Reference

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite development server with Hot Module Replacement |
| `npm run build` | Build production bundle into `dist/` |
| `npm run lint` | Run ESLint across the repository (`npx eslint src` for `src/` only) |
| `npm run preview` | Preview the production `dist/` bundle locally |

> [!CAUTION]
> **Shared Lab PC Hygiene (Before Leaving the Lab)**
> 1. Delete `.env` from the lab computer (`Remove-Item .env`).
> 2. Sign out of GitHub and the Supabase Dashboard in the browser.
> 3. Clear any saved browser passwords/sessions and run `git status` to verify no secrets remain.

---

## 2. Software & Tooling Prerequisites

| Software / Service | Purpose | Notes |
| :--- | :--- | :--- |
| **Node.js (v20+ recommended, verified `v25.8.2`) & npm** | JavaScript runtime and package manager for Vite, React, and ESLint | Required on both laptop and lab PC |
| **Git** | Version control for syncing work between laptop and lab PC | `.env` is ignored via [.gitignore](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/.gitignore) |
| **VS Code / Antigravity IDE** | Code editor and AI coding agent workspace | Uses project rules in [gemini.md](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/gemini.md) |
| **Supabase Cloud Project (`jspukvilutvpuytbbugj`)** | Managed PostgreSQL, Auth, Row Level Security (RLS), and Realtime | Accessed from the browser via publishable key only |
| **Google Fonts (`Inter`)** | Primary UI typeface (`400`, `500`, `600`, `700`) | Loaded via `<link>` in [index.html](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/index.html) |

---

## 3. Installed Packages (`package.json`)

All packages below are already listed in [package.json](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/package.json) and pinned in `package-lock.json`. Running `npm install` installs everything automatically.

### Runtime Dependencies

| Package | Version | Role |
| :--- | :--- | :--- |
| `react` | `^19.3.1` | Core UI component library |
| `react-dom` | `^19.3.1` | DOM renderer for React 19 |
| `react-router-dom` | `^7.18.7` | Client-side routing (`/`, `/login`, `/signup`, `/cart`, `/orders`, `/admin/*`) |
| `@supabase/supabase-js` | `^2.119.2` | Supabase Auth, Postgres queries/RPCs, and Realtime client |
| `lucide-react` | `^1.80.0` | Crisp SVG icon set for nav items, categories, inputs, and alerts |
| `clsx` | `^2.1.1` | Conditional CSS class composition helper |
| `tailwind-merge` | `^3.7.1` | Merges conflicting Tailwind utility classes inside `cn()` |

### Development Dependencies

| Package | Version | Role |
| :--- | :--- | :--- |
| `vite` | `^8.3.6` | Fast dev server and production bundler |
| `@vitejs/plugin-react` | `^6.1.2` | React Fast Refresh and JSX transform for Vite |
| `tailwindcss` | `^4.3.5` | Utility-first CSS v4 engine with `@theme` CSS design tokens |
| `@tailwindcss/vite` | `^4.3.5` | First-party Vite integration for Tailwind v4 |
| `eslint` | `^10.14.0` | JavaScript/JSX static linter |
| `@eslint/js` | `^10.0.1` | Recommended JS lint rules |
| `eslint-plugin-react-hooks` | `^7.1.1` | Enforces React 19 Hook rules (`set-state-in-effect`, deps) |
| `eslint-plugin-react-refresh` | `^0.5.7` | Enforces clean module exports for Vite HMR |
| `globals` | `^17.13.0` | Browser globals definition for ESLint |
| `@types/react` / `@types/react-dom` | `^19.3.0` | Editor IntelliSense type definitions |

*(If recreating installs manually from scratch: `npm install react react-dom react-router-dom @supabase/supabase-js lucide-react clsx tailwind-merge` and `npm install -D vite @vitejs/plugin-react tailwindcss @tailwindcss/vite eslint @eslint/js eslint-plugin-react-hooks eslint-plugin-react-refresh globals`.)*

---

## 4. Environment Variables (`.env`)

Copy [`.env.example`](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/.env.example) to `.env` and populate these two public keys from **Supabase Dashboard → Project Settings → API**:

```ini
VITE_SUPABASE_URL=https://jspukvilutvpuytbbugj.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

> [!IMPORTANT]
> **Never** place the `service_role` / secret key, database password, or personal access tokens in `.env` or anywhere in `src/`.

---

## 5. Supabase Database Setup & SQL Migration Order

Database changes are versioned in `supabase/` and run manually in the **Supabase SQL Editor** (one file per **New query** tab, executed once in order):

1. [supabase/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/supabase/schema.sql)
   - Creates `user_role` and `order_status` enums, `profiles`, `menu_items`, `orders`, `order_items`, triggers (`handle_new_user`, `set_orders_updated_at`), indexes, RLS policies, and Realtime publication on `orders`.
2. [supabase/migrations/20261125000001_student_rpcs_and_is_veg.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/supabase/migrations/20261125000001_student_rpcs_and_is_veg.sql)
   - Adds `menu_items.is_veg` (`boolean not null default true`).
   - Drops direct client `INSERT` policies (`orders_insert_own_pending`, `order_items_insert_own_order`) so students cannot bypass server price calculation.
   - Creates `SECURITY DEFINER` RPCs (`set search_path = public`, `revoke all ... from public, anon`, `grant execute ... to authenticated`):
     - `get_popular_items(p_days, p_limit)`
     - `place_order(p_items, p_note)` (enforces quantity `1–20`, availability, and authoritative `menu_items` pricing)
     - `cancel_order(p_order_id)` (cancels own `pending` order only)
3. [supabase/migrations/20261125000002_grant_data_api_and_reload_schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/supabase/migrations/20261125000002_grant_data_api_and_reload_schema.sql)
   - Grants `USAGE` on `public` to `anon, authenticated`, grants `SELECT` on the four tables to `authenticated`, and runs `notify pgrst, 'reload schema';`.
4. [supabase/seed.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/supabase/seed.sql)
   - Inserts 5 sample canteen dishes (`Masala Dosa`, `Veg Fried Rice`, `Paneer Roll`, `Filter Coffee`, `Lemon Mint Cooler`).

### Auth Setting for Testing
- In **Supabase Dashboard → Authentication → Sign In / Providers → Email**, disable **Confirm email** during local/lab testing so newly signed-up student accounts receive an immediate session.

### Post-Migration SQL Verification
```sql
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename;

select proname, prosecdef
from pg_proc
where proname in ('place_order', 'cancel_order', 'get_popular_items');
```
Expected: No `INSERT` policy on `orders` or `order_items`, and all 3 functions listed with `prosecdef = true`.

---

## 6. Antigravity MCP & Agent Skills Setup (Optional for AI Tooling)

### Supabase MCP Server
Configured in `~/.gemini/antigravity/mcp_config.json` (and synced to `~/.gemini/config/mcp_config.json`):
```json
{
  "mcpServers": {
    "supabase": {
      "serverUrl": "https://mcp.supabase.com/mcp?project_ref=jspukvilutvpuytbbugj&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks"
    }
  }
}
```
To activate on a machine: open **Agent Settings (`Ctrl+,`) → Customizations** (or **··· → MCP Servers → Manage MCP Servers**) and click **Authenticate** next to `supabase` to complete OAuth, then reload the session.

### Installed Agent Skills
Installed via `npx skills add supabase/agent-skills` and tracked in [skills-lock.json](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/skills-lock.json):
- [.agents/skills/supabase](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/.agents/skills/supabase/SKILL.md)
- [.agents/skills/supabase-postgres-best-practices](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/.agents/skills/supabase-postgres-best-practices/SKILL.md)

---

## 7. Design Tokens & Implemented Code Inventory

### Visual Design Tokens ([src/index.css](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/index.css))
All colors are defined once in Tailwind v4 `@theme` — never hard-code hex values in components:
- `brioche` (`#F6F0E6`): page background
- `surface` (`#FFFFFF`): cards, inputs, modals, sidebar, bottom nav
- `flame` (`#651A19`): primary text, headings, logo (`65%–72%` opacity for secondary text, `10%` for borders)
- `heat` (`#CA3732`, hover `#B8312C`): primary buttons, active nav pill, cart badge, links, `2px` focus ring
- `mustard` (`#F2BC45`): active category chip, `"Popular"` badge, `pending` tint (`flame` text)
- `orange` (`#E5883C`): rare hover highlight, `preparing` tint (`flame` text)
- Motion & targets: `150ms` color/shadow transitions only; `min-h-11` (`44px`) touch targets on all controls.

### Implemented Modules (`src/`)

| Layer | File | Responsibility |
| :--- | :--- | :--- |
| **Entry & Routing** | [main.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/main.jsx), [App.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/App.jsx) | Mounts `BrowserRouter`, `AuthProvider`, `CartProvider`; `/` is the canonical Menu route (`/menu` redirects to `/`) |
| **Data Client & Utils** | [supabase.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/supabase.js), [utils.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/utils.js), [errors.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/errors.js) | Single Supabase client, `cn()`, `formatRupees()`, `getFriendlyAuthError()`, `getFriendlyError()` |
| **Data API** | [menu.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/api/menu.js) | `getMenuItems()` (`menu_items` query) and `getPopularItems()` (`rpc('get_popular_items')`) |
| **Contexts** | [AuthContext.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/context/AuthContext.jsx), [auth-context.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/context/auth-context.js), [CartContext.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/context/CartContext.jsx), [cart-context.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/context/cart-context.js) | Supabase auth session/profile listener + `localStorage` (`smart_canteen_cart_v1`) cart storing `{ menu_item_id, quantity }` only |
| **UI Primitives** | `src/components/ui/` ([button](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/ui/button.jsx), [input](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/ui/input.jsx), [card](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/ui/card.jsx), [badge](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/ui/badge.jsx), [skeleton](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/ui/skeleton.jsx), [textarea](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/ui/textarea.jsx)) | Token-mapped accessible primitives with `2px` `heat` focus rings |
| **Layout Shell** | [AppShell.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/AppShell.jsx), [Sidebar.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/Sidebar.jsx), [TopBar.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/TopBar.jsx), [BottomNav.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/BottomNav.jsx), [BrandMark.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/BrandMark.jsx) | Responsive 240px desktop sidebar + mobile sticky header & fixed bottom nav (`pb-28` clearance) |
| **Auth & Menu Components** | [PasswordInput.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/PasswordInput.jsx), [SearchInput.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/SearchInput.jsx), [CategoryChips.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/CategoryChips.jsx), [MenuCard.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/MenuCard.jsx), [PopularCard.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/PopularCard.jsx), [QuantityStepper.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/QuantityStepper.jsx), [VegIndicator.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/VegIndicator.jsx), [EmptyState.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/EmptyState.jsx), [ErrorState.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/ErrorState.jsx), [Toast.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/components/Toast.jsx) | Reusable stateless UI components with zero direct Supabase calls |
| **Pages** | [Login.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Login.jsx), [Signup.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Signup.jsx), [Menu.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Menu.jsx), [Cart.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Cart.jsx), [MyOrders.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/MyOrders.jsx) | `Login`, `Signup`, and `Menu` implemented; `Cart` and `MyOrders` currently render `AppShell` placeholders pending Steps C & D |

---

## 8. Architecture Decision Records (ADRs)

### ADR-001: Browser Cart Stores IDs & Quantities Only
- **Context**: Browser `localStorage` can be inspected or tampered with in DevTools.
- **Decision**: `CartContext` persists only `[{ menu_item_id, quantity }]` under `smart_canteen_cart_v1`. Totals and item snapshots are computed inside `public.place_order` in Postgres.
- **Consequence**: Students keep their cart across refreshes and offline drops without ever risking price manipulation.

### ADR-002: RPC-Only Order Creation & Cancellation (`SECURITY DEFINER`)
- **Context**: Allowing direct client `INSERT` on `orders`/`order_items` lets modified requests submit forged totals; allowing broad `UPDATE` on `orders` risks students modifying non-pending statuses.
- **Decision**: Drop client `INSERT` policies on `orders` and `order_items`, and enforce all writes through `place_order` and `cancel_order` (`SECURITY DEFINER`, `set search_path = public`, explicit `(select auth.uid())` checks, granted to `authenticated` only).
- **Consequence**: `place_order` and `cancel_order` never auto-retry on the client to prevent duplicate orders; buttons disable while pending and show manual retry only.

### ADR-003: Split Context Definitions for Vite Fast Refresh
- **Context**: `eslint-plugin-react-refresh` flags `.jsx` files that export both React components (`AuthProvider`, `CartProvider`) and non-component hooks (`useAuth`, `useCart`).
- **Decision**: Keep `AuthContext`/`useAuth` in `auth-context.js` and `CartContext`/`useCart` in `cart-context.js`, leaving `.jsx` files exporting only Provider components.
- **Consequence**: `npx eslint src` passes cleanly with zero warnings while preserving Vite HMR.

### ADR-004: Central Tailwind v4 `@theme` Design Tokens
- **Context**: Hard-coded hex values drift across components and violate project rules.
- **Decision**: Define `brioche`, `surface`, `flame`, `heat`, `mustard`, `orange`, and semantic tints once in [src/index.css](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/index.css).
- **Consequence**: Zero hex literals in `src/**/*.js(x)`, consistent `2px` `heat` focus rings, and predictable 150ms transitions.

---

## 9. Troubleshooting & Remaining Build Roadmap

### Common Lab Troubleshooting
- **`PGRST205` / `PGRST202` ("Could not find table/function in the schema cache")**: Run [20261125000002_grant_data_api_and_reload_schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/supabase/migrations/20261125000002_grant_data_api_and_reload_schema.sql) in the SQL Editor (or click **Project Settings → Data API → Reload schema cache**).
- **`react-hooks/set-state-in-effect` ESLint error**: Never call `setState` synchronously inside `useEffect`; derive state or call `setState` inside async `.then/.catch/.finally` callbacks.
- **Empty Menu after logging in**: Confirm `seed.sql` ran in the same project (`jspukvilutvpuytbbugj`) and the browser session is signed in (`menu_items` RLS requires `authenticated`).

### Remaining Student Steps (Tracked in [task_plan.md](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/task_plan.md))
1. **Build Step B**: Verify `Menu.jsx` against live `menu_items` + `get_popular_items` RPC in Supabase.
2. **Build Step C**: Implement `Cart.jsx`, `CartLine`, `CartSummary`, and `placeOrder` in `src/lib/api/orders.js`.
3. **Build Step D1**: Implement `MyOrders.jsx`, `OrderCard`, `StatusBadge`, `getMyOrders`, and `cancelOrder`.
4. **Build Step D2**: Add Supabase Realtime subscription to `MyOrders` as its own isolated step.
