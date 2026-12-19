# Project Constitution (`gemini.md`)

> **Law:** This document defines canonical Data Schemas, Behavioral Rules, and Architectural Invariants. Update only when a schema changes, a rule is added, or architecture is modified.

---

## 1. Architecture Invariants

### Layered Architecture (Flask + Vanilla JS + SQLite)
- Frontend (`templates/index.html`, `static/styles.css`, `static/app.js`): static HTML shell, token CSS, and plain ES/DOM SPA calling `/api/...` via `fetch`.
- UI markup and JS never hard-code hex colors (all color tokens live in `static/styles.css`) and never trust client-supplied prices or roles.
- Backend (`app.py`, `db.py`, `promote_admin.py`) runs on `http://127.0.0.1:5000` using Python `Flask` plus built-in `sqlite3`, `hashlib.scrypt`, and `hmac`.
- Local SQLite database (`data/canteen.db`) is auto-created and seeded on startup from `sqlite/schema.sql` and `sqlite/seed.sql` (plus demo staff account `admin@canteen.local` / `admin1234` unless `SEED_DEMO_ADMIN=false`).
- Client cart lives in `localStorage` (`smart_canteen_cart_v1`) and stores `{ menu_item_id, quantity }` only.
- Prices, totals, user roles (`student` forced on signup/guest), and order statuses always come from the SQLite server — never from the browser.

### Approved Visual Tokens (`static/styles.css`)
- `brioche` (`#F6F0E6`): page background
- `surface` (`#FFFFFF`): cards, inputs, modals, sidebar, bottom nav
- `flame` (`#651A19`): primary text, headings, logo, sidebar text (`65%` secondary text, `10%` borders)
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

### `GET /api/menu`
```json
[
  {
    "id": "uuid",
    "name": "text",
    "description": "text",
    "price": 45.0,
    "category": "text",
    "image_url": "text | null",
    "is_veg": true,
    "is_available": true
  }
]
```

### `GET /api/menu/popular?days=7&limit=8`
```json
[
  {
    "id": "uuid",
    "name": "text",
    "description": "text",
    "price": 45.0,
    "category": "text",
    "image_url": "text | null",
    "is_veg": true,
    "is_available": true,
    "times_ordered": 12
  }
]
```

### `POST /api/orders`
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

### `GET /api/orders`
```json
[
  {
    "id": "uuid",
    "order_number": 1,
    "status": "pending | preparing | ready | completed | cancelled",
    "total": 90.0,
    "note": "text | null",
    "created_at": "timestamp",
    "order_items": [
      {
        "id": "uuid",
        "item_name": "text",
        "unit_price": 45.0,
        "quantity": 2
      }
    ]
  }
]
```

### `POST /api/orders/<order_id>/cancel`
```json
{
  "output": { "ok": true },
  "errors": ["Order cannot be cancelled"]
}
```

### Admin & Counter Endpoints
- `POST /api/admin/menu`, `PATCH /api/admin/menu/<item_id>`, `DELETE /api/admin/menu/<item_id>`: Admin-only (`403` for students) menu CRUD.
- `GET /api/admin/orders`, `PATCH /api/admin/orders/<order_id>/status`: Admin-only queue and validated transitions (`pending -> preparing|cancelled`, `preparing -> ready|cancelled`, `ready -> completed`).
- `GET /api/admin/summary`, `GET /api/admin/orders.csv`, `POST /api/admin/demo-orders`: Admin-only daily KPIs + grouped prep batches, sanitized CSV export, and 3-order demo seeder.
- `GET /api/counter`: Public read-only ticket feed (`order_number`, `status`, `item_count`, `updated_at` for `preparing`/`ready` orders; zero PII).

---

## 3. Behavioral Rules & Invariants
1. **Mentor Tone & Copy**: Short, plain explanations. Friendly UI error messages; never expose raw SQL/server internals.
2. **Reliability & Retries**:
   - Reads (`menu`, `orders`, `admin/orders`): flat skeleton loading + error state with manual `Retry` button; 15s polling when active orders or admin queue are open.
   - Mutations (`placeOrder`, `cancelOrder`, admin menu CRUD, order status transitions): **NEVER auto-retry** (prevents duplicate mutations). Disable button while running, report result, allow manual retry only.
   - Offline/network cut: show clear offline message and preserve `localStorage` cart.
3. **Security**: Passwords hashed with `hashlib.scrypt` + random salt; sessions stored in HMAC-SHA256 signed `HttpOnly` cookie (`sc_session`); public signup and guest sign-in always force `role = 'student'`; `/api/admin/*` requires `role = 'admin'`.
4. **Scope Guard**: Student ordering (`Auth/Guest -> Menu -> Cart -> My Orders -> Cancel`) and Staff Admin (`Orders Queue -> Status Transitions + Menu CRUD`) are active scope. Online payments, AI features, and ratings stay out of scope.

---

## 4. Maintenance Log
- **2026-11-25**: Initialized Project Constitution under Protocol 0 (Supabase architecture).
- **2026-12-03**: Switched backend to local SQLite (`data/canteen.db`) + zero-dependency Node API (`server/index.js`) per `ADR-001`.
- **2026-12-04**: Added ephemeral guest sign-in (`POST /api/auth/guest`), admin menu & order queue, and CLI promotion.
- **2026-12-19**: Converted runtime to Python `Flask` + plain HTML/CSS/JS (`templates/`, `static/`) + standard Python `sqlite3` (`data/canteen.db`) per `ADR-002` for college lab compatibility; added Staff Kitchen KPIs/Prep Queue/CSV/Demo Seeder and `/counter` Pickup Board.
