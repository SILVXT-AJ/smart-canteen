# ADR-001: Local SQLite with Built-in Node API for Lab Reliability

## Status
Accepted

## Date
2026-12-03

## Context
Smart Canteen must run reliably during college lab evaluations where:
- Outbound cloud connections (including `*.supabase.co` and MongoDB Atlas) may be blocked by lab firewalls or proxies.
- Lab PCs often restrict installing or running background database daemons (`mongod`, local MySQL services, or native C++ build toolchains).
- Evaluators need to inspect the relational table structure (`profiles`, `menu_items`, `orders`, `order_items`) and observe live row updates directly on the lab machine.

## Decision
Use a local SQLite database (`data/canteen.db`) initialized from [sqlite/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/schema.sql) and [sqlite/seed.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/seed.sql), served by a zero-dependency Node HTTP API ([server/index.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/server/index.js)) using Node's built-in `node:sqlite` (`DatabaseSync`), `node:http`, and `node:crypto` (`scryptSync` + HMAC-signed `HttpOnly` session cookies), proxied at `/api` by Vite.

## Alternatives Considered

### Cloud Supabase
- Pros: Already scaffolded (`supabase/schema.sql`), managed auth and Realtime.
- Cons: Fails completely if the lab network blocks `*.supabase.co`.
- Rejected: Unacceptable demo risk on restricted lab networks.

### MongoDB (Local or Atlas)
- Pros: Familiar document store.
- Cons: Atlas has the same network block risk; local `mongod` requires admin installation on lab PCs and rewrites our relational schema.
- Rejected: Higher operational friction with no benefit for relational order/item data.

### MySQL (XAMPP / Workbench)
- Pros: Familiar phpMyAdmin/Workbench UI if pre-installed.
- Cons: Dependent on port `3306`, root passwords, and manual `.sql` import on every lab PC.
- Rejected: SQLite avoids service/port setup entirely while keeping standard SQL tables.

## Consequences
- `npm install && npm run dev` starts both the API server (`:3001`) and Vite frontend (`:5173`) offline with zero external database setup.
- Evaluators can inspect `data/canteen.db` live using VS Code **SQLite Viewer** or **DB Browser for SQLite**.
- Requires **Node.js 22.13+** (verified on `v25.8.2`) for unflagged `node:sqlite`.
- Live updates in `MyOrders` use a manual Refresh button plus 15s active-order polling instead of Supabase Realtime.
