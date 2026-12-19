# Smart Canteen Management System — Complete Setup, Architecture & Lab Guide

This document is the single-source setup handbook for running, inspecting, and developing **Smart Canteen** on a fresh lab PC or laptop. It runs **100% offline** using **SQLite** (`data/canteen.db`) and a zero-dependency Node HTTP API (`server/index.js`).

---

## 1. Lab PC Quick Start (2-Minute Offline Setup)

```bash
# 1. Verify Node.js (v22.13+ required for built-in node:sqlite; verified on v25.8.2)
node -v
npm -v

# 2. Clone the repository (or pull latest if already cloned)
git clone https://github.com/SILVXT-AJ/smart-canteen.git
cd smart-canteen

# 3. Install dependencies
npm install

# 4. Start BOTH the SQLite API server (:3001) and Vite frontend (:5173)
npm run dev
```

Open `http://localhost:5173`. On first run, `server/db.js` automatically creates `data/canteen.db` from [sqlite/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/schema.sql) and seeds 5 dishes from [sqlite/seed.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/seed.sql). **No `.env` file or internet connection is required.**

### Commands Reference

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start SQLite API (`127.0.0.1:3001`) + Vite frontend (`localhost:5173`) together |
| `npm run dev:api` | Start only the Node/SQLite API server |
| `npm run admin:promote -- <email>` | Promote an existing student profile in `data/canteen.db` to `admin` |
| `npm test` | Run automated Node API & utility unit tests (`node --test`) |
| `npm run lint` | Run ESLint across `src/`, `server/`, and config files |
| `npm run build` | Build production frontend bundle into `dist/` |

### Local Demo Admin & Guest Sign-In
- **Demo Staff Account (non-production only):** `admin@canteen.local` / `admin1234` (auto-seeded when `data/canteen.db` has zero admins and `SEED_DEMO_ADMIN !== 'false'`).
- **Guest Student Mode:** Use **Continue as guest** on `/login` for a temporary 2-hour student session.

---

## 2. How to Inspect the SQLite Database Structure (For Lab Evaluators)

The entire database lives in **`data/canteen.db`** (auto-created on `npm run dev`):
- **VS Code**: Install/open **SQLite Viewer** (or **SQLite3 Editor**) and click `data/canteen.db` to browse `profiles`, `menu_items`, `orders`, and `order_items` and watch rows update live after signing up, placing an order, or cancelling.
- **Standalone GUI**: Open `data/canteen.db` in **DB Browser for SQLite** (portable `.exe`, no admin install needed).
- **Schema file**: [sqlite/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/schema.sql) shows all 4 tables, foreign keys, `CHECK` constraints, and indexes.

---

## 3. Software & Packages

| Dependency | Version / Source | Purpose |
| :--- | :--- | :--- |
| **Node.js (`node:sqlite`, `node:http`, `node:crypto`)** | `v22.13+` (verified `v25.8.2`) | Zero-dependency SQLite DB (`DatabaseSync`), REST API server, `scrypt` password hashing, and HMAC session cookies |
| `react` / `react-dom` | `^19.3.1` | Frontend UI library |
| `react-router-dom` | `^7.18.7` | Student routes (`/`, `/login`, `/signup`, `/cart`, `/orders`) |
| `lucide-react` | `^1.80.0` | Crisp SVG icons |
| `clsx` / `tailwind-merge` | `^2.1.1` / `^3.7.1` | `cn()` utility for Tailwind class composition |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.5` | Design tokens (`@theme` in `src/index.css`) |
| `vite` / `eslint` | `^8.3.6` / `^10.14.0` | Bundler (`/api` proxy in `vite.config.js`) and linter |

*(Legacy Supabase files remain in `supabase/` and `src/lib/supabase.js` for reference; the active student runtime uses local SQLite via `/api/*`.)*

---

## 4. Architecture & Implemented Files

```text
Browser (React + Vite :5173) ──fetch('/api/...')──► Vite Proxy ──► Node API (:3001) ──► data/canteen.db
```

- **Backend (`server/`, `sqlite/`)**:
  - [sqlite/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/schema.sql) & [sqlite/seed.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/seed.sql) — 4 relational tables + 5 seeded canteen dishes (with static local dish images in `public/images/menu/`).
  - [server/db.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/server/db.js) — Opens `data/canteen.db` (`WAL` mode + `foreign_keys = ON`), initializes schema, seeds dishes and demo admin on empty DB.
  - [server/index.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/server/index.js) & [server/admin.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/server/admin.js) — Auth (`signup`, `login`, `guest`, `logout`, `me`), menu & popular dishes, transactional student orders + cancel, role-gated `/api/admin/*` CRUD & queue transitions, and SSE `/api/orders/stream`.
  - [server/promote-admin.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/server/promote-admin.js) — CLI helper to promote an existing email to `role = 'admin'`.
  - [server/dev.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/server/dev.js) — Starts API server + Vite together on `npm run dev`.
  - [server/api.test.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/server/api.test.js) — Automated integration tests against isolated temp SQLite DBs.
- **Frontend (`src/`)**:
  - **Tokens**: [src/index.css](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/index.css) (`brioche #F6F0E6`, `surface #FFFFFF`, `flame #651A19`, `heat #CA3732`, `mustard #F2BC45`, `orange #E5883C`, zero image animations, flat cards).
  - **API & Contexts**: [client.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/api/client.js), [menu.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/api/menu.js), [orders.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/api/orders.js), [admin.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/api/admin.js), [useOrderStream.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/lib/useOrderStream.js), [AuthContext.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/context/AuthContext.jsx), [CartContext.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/context/CartContext.jsx).
  - **Pages**: [Login.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Login.jsx), [Signup.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Signup.jsx), [Menu.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Menu.jsx), [Cart.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/Cart.jsx), [MyOrders.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/MyOrders.jsx), [AdminOrders.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/admin/AdminOrders.jsx), [AdminMenu.jsx](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/src/pages/admin/AdminMenu.jsx).

---

## 5. Architecture Decision Records

- [ADR-001: Local SQLite with Built-in Node API](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/docs/decisions/ADR-001-sqlite-over-cloud-supabase.md) — Explains why we moved from cloud Supabase to local SQLite (`node:sqlite`), alternatives considered (MongoDB, MySQL), and operational trade-offs.

---

## 6. Shared Lab PC Hygiene & Troubleshooting

- **Before leaving a shared lab PC**: Run `Remove-Item data\canteen.db* -ErrorAction SilentlyContinue` if you want to wipe test accounts/orders, sign out of GitHub in the browser, and clear saved credentials.
- **If `node:sqlite` fails on an older lab PC (`Node 18/20`)**: Check `node -v`; `node:sqlite` requires Node `22.13+`. Update Node or switch `server/db.js` to `sql.js`.
- **Resetting local DB**: Stop `npm run dev`, delete `data/canteen.db*`, and restart `npm run dev` to recreate and re-seed cleanly.
