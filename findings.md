# Findings — Research, Discoveries & Constraints

## 1. Python Flask + Local SQLite Architecture (2026-12-19)
- **Lab Constraint**: College lab PCs lack Node.js/React build tools while supporting Python `3.10+` and `pip`. Moving to `Flask` + static HTML/CSS/JS + built-in `sqlite3` removes all Node/npm build steps (`ADR-002`).
- **Windows SQLite Connection Lifecycle**: Python's `with sqlite3.connect(...) as conn:` commits/rolls back transactions without closing the file handle, causing `[WinError 32]` locks during temp cleanup. Explicit `conn.close()` in `finally` blocks in `db.py` and `promote_admin.py` resolves this cleanly.
- **Legacy Image Migration**: Existing `data/canteen.db` files created by the archived Node build stored `/images/menu/...`. `init_db()` automatically upgrades those rows to `/static/images/menu/...` on startup.
- **CSV & Counter Safety**: `/api/admin/orders.csv` escapes formula prefixes (`=`, `+`, `-`, `@`) and `/api/counter` exposes only `order_number`, `status`, `item_count`, and `updated_at` (no student PII).
