# Project Constitution (`gemini.md`)

> **Law:** This document defines canonical Data Schemas, Behavioral Rules, and Architectural Invariants. Update only when a schema changes, a rule is added, or architecture is modified.

---

## 1. Architecture Invariants

### Unidirectional Frontend Layers (`src/`)
- `src/pages/*` → `src/components/*` → `src/context/*` → `src/lib/api/*` → `src/lib/supabase.js`.
- UI components never call `supabase` directly and never hard-code hex colors.
- Client cart lives in `localStorage` (`smart_canteen_cart_v1`) and stores `{ menu_item_id, quantity }` only.
- Prices, totals, user roles, and order statuses always come from Supabase Postgres — never from the browser.
- Only `VITE_SUPABASE_URL` and the publishable/anon `VITE_SUPABASE_ANON_KEY` are used in `.env`. Secret / `service_role` keys, DB passwords, and access tokens are strictly forbidden.
- Database changes are authored in `supabase/migrations/` and run manually by the owner in the Supabase SQL Editor.

### Approved Visual Tokens (`src/index.css`)
- `brioche` (`#F6F0E6`): page background
- `surface` (`#FFFFFF`): cards, inputs, modals, sidebar, bottom nav
- `flame` (`#651A19`): primary text, headings, logo, sidebar text (`65%`–`72%` opacity for secondary text, `10%` for borders)
- `heat` (`#CA3732`): primary buttons (`#B8312C` hover), active nav item, cart badge, links, `2px` focus ring
- `mustard` (`#F2BC45`): highlights only — active category chip, `"Popular"` label, `pending` status (`flame` text)
- `orange` (`#E5883C`): rare accent — hover highlights, `preparing` status (`flame` text)

---

## 2. Canonical Data Schemas (Confirmed in Phase 1 Discovery)

### Browser Cart (`localStorage`)
```json
[
  {
    "menu_item_id": "uuid",
    "quantity": 2
  }
]
```

### Profile (`public.profiles`)
```json
{
  "id": "uuid",
  "full_name": "text",
  "role": "student | admin"
}
```

### `getMenuItems()` Output (`public.menu_items`)
```json
[
  {
    "id": "uuid",
    "name": "text",
    "description": "text | null",
    "price": 40.00,
    "category": "text",
    "image_url": "text | null",
    "is_veg": true,
    "is_available": true
  }
]
```

### `getPopularItems()` (`rpc('get_popular_items')`)
```json
{
  "input": {
    "p_days": 7,
    "p_limit": 8
  },
  "output": [
    {
      "id": "uuid",
      "name": "text",
      "description": "text | null",
      "price": 40.00,
      "category": "text",
      "image_url": "text | null",
      "is_veg": true,
      "is_available": true,
      "times_ordered": 12
    }
  ]
}
```

### `placeOrder()` (`rpc('place_order')`)
```json
{
  "input": {
    "p_items": [
      {
        "menu_item_id": "uuid",
        "quantity": 2
      }
    ],
    "p_note": "text (max 200 chars) | null"
  },
  "output": "uuid (order_id)",
  "errors": [
    "Not signed in",
    "Cart is empty",
    "Invalid quantity",
    "An item is no longer available"
  ]
}
```

### `getMyOrders()` Output (`public.orders` + `public.order_items`)
```json
[
  {
    "id": "uuid",
    "order_number": 17,
    "status": "pending | preparing | ready | completed | cancelled",
    "total": 110.00,
    "note": "text | null",
    "created_at": "timestamp",
    "order_items": [
      {
        "id": "uuid",
        "item_name": "text",
        "unit_price": 40.00,
        "quantity": 2
      }
    ]
  }
]
```

### `cancelOrder()` (`rpc('cancel_order')`)
```json
{
  "input": {
    "p_order_id": "uuid"
  },
  "output": null,
  "errors": [
    "Order cannot be cancelled"
  ]
}
```

---

## 3. Behavioral Rules & Invariants
1. **Mentor Tone & Copy**: Short, plain explanations, one concept at a time. UI error messages are friendly and never expose raw Postgres/PostgREST errors.
2. **Reliability & Retries**:
   - Reads (`menu`, `orders`): skeleton loading + error state with manual `Retry` button; no silent infinite retries.
   - Mutations (`placeOrder`, `cancelOrder`): **NEVER auto-retry** (prevents duplicate orders). Disable button while running, report result, allow manual retry only.
   - Offline/network cut: show clear offline message and preserve `localStorage` cart.
   - Every screen handles `loading`, `empty`, `error`, and `success` states.
3. **Security**: RLS stays enabled on all tables; never weaken a policy. Only publishable key in frontend.
4. **Scope Guard**: Build one approved step at a time (Auth → Menu → Cart → My Orders). No admin side, payments, AI, reviews, or unsolicited package installs.

---

## 4. Maintenance Log
- **2026-11-25**: Initialized Project Constitution under Protocol 0.
- **2026-11-25**: Locked Phase 1 Discovery payloads, behavioral rules, and SQL migration strategy (`supabase/migrations/20261125000001_student_rpcs_and_is_veg.sql`).
