# Progress Log

## 2026-12-19 — Python Flask Conversion & Kitchen Workflow Upgrade
- **Conversion**: Replaced Node/React runtime on `main` with `app.py`, `db.py`, `promote_admin.py`, `templates/index.html`, `static/styles.css`, `static/app.js`, and `tests/test_app.py`.
- **Windows & Image Fixes**: Fixed unclosed SQLite handles in `db.py` / `promote_admin.py` (`16fa80a`) and upgraded legacy `/images/menu/...` DB rows (`9607af1`).
- **Kitchen Command Center & Pickup Board**: Added `GET /api/admin/summary` (today's KPIs + grouped prep batches), `GET /api/admin/orders.csv`, `POST /api/admin/demo-orders`, wait-time highlight (`>= 5m`) + 2-step inline cancel confirmation in `/admin/orders`, and the live `/counter` (`GET /api/counter`) Pickup Board.
