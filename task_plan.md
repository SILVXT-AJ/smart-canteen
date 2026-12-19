# Task Plan — Smart Canteen (Python Flask + SQLite Edition)

> **Status:** Active on branch `main` — Student ordering, Staff Kitchen dashboard, Pickup Board (`/counter`), and automated tests complete.

---

## Completed Tasks
- [x] **Stack Migration**: Archived React/Vite/Node codebase on `archive/react-node` (`bab3730`); moved `main` to Python `Flask` + plain HTML/CSS/JS + local SQLite (`data/canteen.db`).
- [x] **Database & Auth**: Auto-initialized `sqlite/schema.sql` + `sqlite/seed.sql` in [db.py](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/db.py) with `hashlib.scrypt` passwords, HMAC-signed `HttpOnly` cookies, guest login, and [promote_admin.py](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/promote_admin.py).
- [x] **Student Flow**: Menu search/category filter/popular strip, `localStorage` cart (`1..20` qty + 200-char note), server-side order pricing, My Orders, and pending-only cancellation.
- [x] **Kitchen Staff & Pickup Board**: Daily KPI summary (`GET /api/admin/summary`), grouped Prep Batch Strip, wait-time aging flags (`>= 5m`), 2-step inline cancel confirmation, CSV export (`GET /api/admin/orders.csv`), 1-click demo order seeder (`POST /api/admin/demo-orders`), and non-PII live Pickup Board (`/counter`, `GET /api/counter`).
- [x] **CI & Documentation**: Python 3.12 `unittest` CI workflow, token guard, `setup.md`, `README.md`, `gemini.md`, and `docs/decisions/ADR-002-python-flask-vanilla-js-for-lab.md`.
