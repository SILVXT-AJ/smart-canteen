# Project Constitution (`gemini.md`)

> **Law:** This document defines canonical Data Schemas, Behavioral Rules, and Architectural Invariants. Update only when a schema changes, a rule is added, or architecture is modified.

---

## 1. Architecture Invariants

### Layered Architecture (`src/` + `server/`)
- Frontend flow: `src/pages/*` → `src/components/*` → `src/context/*` → `src/lib/api/*` (`/api/...`).
- UI components never hard-code hex colors and never contain direct HTTP/database logic.
- Backend API (`server/index.js` + `server/admin.js` + `server/db.js`) runs on `http://127.0.0.1:3001` via Node's built-in `node:http`, `node:crypto`, and `node:sqlite`, proxied at `/api` by Vite (`vite.config.js`).
- Local SQLite database (`data/canteen.db`) is auto-created and seeded on startup from `sqlite/schema.sql` and `sqlite/seed.sql` (see `docs/decisions/ADR-001-sqlite-over-cloud-supabase.md`).
- Client cart lives in `localStorage` (`smart_canteen_cart_v1`) and stores `{ menu_item_id, quantity }` only.
- Prices, totals, user roles (`student` forced on signup), and order statuses always come from the SQLite server — never from the browser.

### Approved Visual Tokens (`src/index.css`)
- `brioche` (`#F6F0E6`): page background
- `surface` (`#FFFFFF`): cards, inputs, modals, sidebar, bottom nav
- `flame` (`#651A19`): primary text, headings, logo, sidebar text (`65%`–`72%` opacity for secondary text, `10%` for borders)
- `heat` (`#CA3732`): primary buttons (`#B8312C` hover), active nav item, cart badge, links, `2px` focus ring
- `mustard` (`#F2BC45`): highlights only — active category chip, `"Popular"` label, `pending` status (`flame` text)
- `orange` (`#E5883C`): rare accent — hover highlights, `preparing` status (`flame` text)
- Zero image animations, zero card hover shadows, and flat calm skeleton blocks.

---

## 2. Canonical Data Schemas

### Browser Cart (`localStorage`)
```json
[
  {
    "menu_item_id": "uuid",
    "quantity": 2
  }
]
```

### User / Profile (`profiles` & `/api/auth/me`)
```json
{
  "id": "uuid",
  "email": "text",
  "full_name": "text",
  "role": "student | admin"
}
```

### `getMenuItems()` (`GET /api/menu`)
```json
[
  {
    "id": "uuid",
    "name": "text",
    "description": "text",
    "price": 45.00,
    "category": "text",
    "image_url": "text | null",
    "is_veg": true,
    "is_available": true
  }
]
```

### `getPopularItems()` (`GET /api/menu/popular?days=7&limit=8`)
```json
[
  {
    "id": "uuid",
    "name": "text",
    "description": "text",
    "price": 45.00,
    "category": "text",
    "image_url": "text | null",
    "is_veg": true,
    "is_available": true,
    "times_ordered": 12
  }
]
```

### `placeOrder()` (`POST /api/orders`)
```json
{
  "input": {
    "items": [{ "menu_item_id": "uuid", "quantity": 2 }],
    "note": "text (max 200 chars) | null"
  },
  "output": { "id": "uuid" },
  "errors": [
    "Not signed in",
    "Cart is empty",
    "Invalid quantity",
    "An item is no longer available"
  ]
}
```

### `getMyOrders()` (`GET /api/orders`)
```json
[
  {
    "id": "uuid",
    "order_number": 1,
    "status": "pending | preparing | ready | completed | cancelled",
    "total": 90.00,
    "note": "text | null",
    "created_at": "timestamp",
    "order_items": [
      {
        "id": "uuid",
        "item_name": "text",
        "unit_price": 45.00,
        "quantity": 2
      }
    ]
  }
]
```

### `cancelOrder()` (`POST /api/orders/:id/cancel`)
```json
{
  "output": { "ok": true },
  "errors": ["Order cannot be cancelled"]
}
```

### Admin & Live Orders (`/api/admin/*`, `GET /api/orders/stream`)
- `POST /api/admin/menu`, `PATCH /api/admin/menu/:id`, `DELETE /api/admin/menu/:id`: Admin-only (`403` for students) menu CRUD.
- `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`: Admin-only queue and validated transitions (`pending -> preparing|cancelled`, `preparing -> ready|cancelled`, `ready -> completed`).
- `GET /api/orders/stream`: Authenticated SSE stream emitting `event: order-updated` (`{ orderId, status }`) to admins and the owning student.

---

## 3. Behavioral Rules & Invariants
1. **Mentor Tone & Copy**: Short, plain explanations. Friendly UI error messages; never expose raw SQL/server internals.
2. **Reliability & Retries**:
   - Reads (`menu`, `orders`, `admin/orders`): flat skeleton loading + error state with manual `Retry` button; live SSE updates backed by 15s polling fallback.
   - Mutations (`placeOrder`, `cancelOrder`, admin menu CRUD, order status transitions): **NEVER auto-retry** (prevents duplicate mutations). Disable button while running, report result, allow manual retry only.
   - Offline/network cut: show clear offline message and preserve `localStorage` cart.
3. **Security**: Passwords hashed with `crypto.scryptSync` + salt; sessions stored in HMAC-SHA256 signed `HttpOnly` cookie (`sc_session`); public signup and guest sign-in always force `role = 'student'`; `/api/admin/*` requires `role = 'admin'`.
4. **Scope Guard**: Student ordering (`Auth/Guest → Menu → Cart → My Orders → Cancel`) and Staff Admin (`Orders Queue → Status Transitions + Menu CRUD + Live SSE`) are active scope. Online payments, AI features, and ratings stay out of scope.

---

## 4. Maintenance Log
- **2026-11-25**: Initialized Project Constitution under Protocol 0 (Supabase architecture).
- **2026-12-03**: Switched backend to local SQLite (`data/canteen.db`) + zero-dependency Node API (`server/index.js`) per `ADR-001`; tightened UI to flat minimal surfaces with static dish images and completed Cart + My Orders student flow.
- **2026-12-04**: Added ephemeral guest sign-in (`POST /api/auth/guest`), admin menu & order queue (`/api/admin/*`), SSE live order updates (`/api/orders/stream`), CLI promotion (`server/promote-admin.js`), and local demo admin seeding.
