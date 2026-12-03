# Smart Canteen — Local SQLite Backend & Minimal Student UI Design

**Date:** 2026-12-03  
**Status:** Proposed (awaiting review before implementation plan)

---

## 1. Context & Goal

College lab networks may block cloud Supabase (`*.supabase.co`), and lab evaluators need to inspect the database schema and live rows directly on the lab PC. Switching the backend from cloud Supabase to a **local SQLite database (`data/canteen.db`) served by a zero-dependency Node API (`server/index.js`)** keeps the exact 4-table relational model, runs 100% offline in the lab, and preserves all existing React UI layers (`pages -> components -> context -> lib/api`).

At the same time, the student UI is tightened to be strictly minimal: **zero image animations**, flat card borders (`border-flame/10`), no pulsing skeleton animations, and 5 static generated dish images in `public/images/menu/`.

---

## 2. Architecture Overview

```text
Browser (React + Vite :5173)
  │  fetch('/api/...')  [Vite dev proxy -> :3001, same-origin HttpOnly cookie]
  ▼
Node API Server (server/index.js :3001)
  │  node:http + node:crypto (scrypt + HMAC session) + node:sqlite (DatabaseSync)
  ▼
SQLite Database (data/canteen.db)
  └─ Inspectable live in VS Code SQLite Viewer / DB Browser for SQLite
```

### Runtime Assumption (Lab PC Node Version)
- Uses Node's built-in `node:sqlite` (`DatabaseSync`, verified on `v25.8.2`) so no native C++ build tools (`node-gyp` / `better-sqlite3`) are needed on Windows lab PCs.
- **Requirement:** Lab PC must run **Node.js `22.13+` / `24+` / `25+`**. (If a lab PC has Node 18/20, `sql.js` WASM is the fallback.)

---

## 3. SQLite Database Design (`sqlite/schema.sql`, `sqlite/seed.sql`)

Initialized automatically by `server/db.js` on startup if `data/canteen.db` does not yet contain tables (`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;`):

1. **`profiles`**: `id TEXT PRIMARY KEY`, `email TEXT UNIQUE NOT NULL`, `password_hash TEXT NOT NULL`, `full_name TEXT NOT NULL DEFAULT ''`, `role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin'))`, `created_at TEXT NOT NULL`
2. **`menu_items`**: `id TEXT PRIMARY KEY`, `name TEXT NOT NULL`, `description TEXT NOT NULL DEFAULT ''`, `price REAL NOT NULL CHECK (price >= 0)`, `category TEXT NOT NULL DEFAULT 'General'`, `image_url TEXT`, `is_veg INTEGER NOT NULL DEFAULT 1`, `is_available INTEGER NOT NULL DEFAULT 1`, `created_at TEXT NOT NULL`
3. **`orders`**: `id TEXT PRIMARY KEY`, `order_number INTEGER NOT NULL UNIQUE`, `user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`, `status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','preparing','ready','completed','cancelled'))`, `total REAL NOT NULL CHECK (total >= 0)`, `note TEXT NOT NULL DEFAULT ''`, `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL`
4. **`order_items`**: `id TEXT PRIMARY KEY`, `order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE`, `menu_item_id TEXT REFERENCES menu_items(id) ON DELETE SET NULL`, `item_name TEXT NOT NULL`, `unit_price REAL NOT NULL CHECK (unit_price >= 0)`, `quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20)`

- `data/canteen.db*` is gitignored so local test data isn't committed; `sqlite/schema.sql` and `sqlite/seed.sql` are committed for clean recreation and review.

---

## 4. API & Auth Endpoints (`server/index.js`)

| Endpoint | Auth | Behavior |
| :--- | :--- | :--- |
| `POST /api/auth/signup` | Public | Validates name/email/password (`>= 6` chars), hashes password with `crypto.scryptSync` + per-user salt, forces `role = 'student'`, sets `HttpOnly` HMAC-signed cookie `sc_session`. |
| `POST /api/auth/login` | Public | Verifies email + `scryptSync` hash with `timingSafeEqual`, sets `sc_session` cookie. |
| `POST /api/auth/logout` | Any | Clears `sc_session` cookie. |
| `GET /api/auth/me` | Optional | Returns `{ user: { id, email, full_name, role } }` or `{ user: null }`. |
| `GET /api/menu` | Required | Returns all `menu_items` ordered by `category, name` with `is_veg` / `is_available` mapped to booleans. |
| `GET /api/menu/popular` | Required | Aggregates non-cancelled `order_items` over last `p_days` (default 7, limit 8), returning menu fields + `times_ordered`. |
| `POST /api/orders` | Required | Runs inside `BEGIN IMMEDIATE ... COMMIT`: validates non-empty array, integer qty `1..20` (and grouped qty `<= 20`), checks `is_available = 1`, reads authoritative `price` & `name` from `menu_items`, clamps `note` to 200 chars, computes `total` server-side, assigns next `order_number`, returns `{ id }`. |
| `GET /api/orders` | Required | Returns `req.user.id`'s orders newest-first with nested `order_items`. |
| `POST /api/orders/:id/cancel` | Required | Updates `status = 'cancelled', updated_at = ...` only where `id = ? AND user_id = ? AND status = 'pending'`. Returns `400` `"Order cannot be cancelled"` if 0 rows matched. |

---

## 5. Frontend Integration & Minimal UI Polish

### Data & Auth Swap (Smallest Diff)
- **`vite.config.js`**: Add `server.proxy: { '/api': 'http://localhost:3001' }`.
- **`package.json`**: Update `"dev"` script to start both `server/index.js` and `vite` via a tiny `server/dev.js` launcher (`npm run dev` stays a single command).
- **`src/lib/api/client.js`**: Shared `apiFetch(path, options)` wrapping `fetch` with JSON headers, `credentials: 'same-origin'`, and clean error extraction.
- **`src/context/AuthContext.jsx`**: Replace Supabase Auth listeners with `/api/auth/*` calls while keeping the exact same exported context shape (`user`, `profile`, `loading`, `displayName`, `userInitial`, `isAuthenticated`, `signIn`, `signUp`, `signOut`).
- **`src/lib/api/menu.js` & `src/lib/api/orders.js`**: Call `/api/menu`, `/api/menu/popular`, `POST /api/orders`, `GET /api/orders`, `POST /api/orders/:id/cancel`. Mutations never auto-retry.

### Minimal UI & Generated Images
- Generate 5 static dish images into `public/images/menu/` (`masala-dosa.png`, `veg-fried-rice.png`, `paneer-roll.png`, `filter-coffee.png`, `lemon-mint-cooler.png`) and set them in `sqlite/seed.sql`.
- Remove `hover:shadow-sm` / transition classes on `MenuCard`, `PopularCard`, and `<img>` elements (images stay completely static).
- Remove `animate-pulse` from `Skeleton` (`src/components/ui/skeleton.jsx`) for flat calm loading blocks.
- Complete **Cart** (`CartLine`, `CartSummary`, `Cart.jsx`) and **My Orders** (`StatusBadge`, `OrderCard`, `MyOrders.jsx` with manual Refresh button + lightweight 15s polling while pending orders exist).

---

## 6. Verification Strategy

1. **Automated API + DB Tests (`node --test server/api.test.js`)**:
   - Temp SQLite DB per run verifying: signup role lock (`student`), `place_order` ignoring browser prices, rejecting qty `< 1` or `> 20` and sold-out items, and `cancel_order` blocking other users or non-pending orders.
2. **Frontend Build & Lint**: `npm run lint` and `npm run build` pass with zero errors and zero hard-coded hex values.
3. **End-to-End Flow**: `npm run dev` → Signup → Browse Menu with static images → Add to Cart → Place Order → View `pending` Order → Cancel Order → Inspect live rows in `data/canteen.db`.
