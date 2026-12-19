# Smart Canteen Management System — Lab Setup & Architecture Guide

This document explains how to run, test, and inspect **Smart Canteen** on a college lab PC or personal laptop. It runs **100% offline** using **Python Flask**, **plain HTML/CSS/JS** (no Node.js or build tools), and a local **SQLite** database (`data/canteen.db`).

*(The earlier React + Vite + Node.js version is preserved on git branch `archive/react-node`.)*

---

## 1. Lab PC Quick Start

```bash
# 1. Verify Python 3.10+ and pip
python --version
pip --version

# 2. Clone the repository (or pull latest if already cloned)
git clone https://github.com/SILVXT-AJ/smart-canteen.git
cd smart-canteen

# 3. Create/activate a virtual environment (recommended) and install Flask
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt

# 4. Start the app
python app.py
```

Open `http://127.0.0.1:5000`. On first run, [db.py](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/db.py) automatically creates `data/canteen.db` from [sqlite/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/schema.sql), seeds 5 dishes from [sqlite/seed.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/seed.sql), and creates a local demo staff account (`admin@canteen.local` / `admin1234`, unless `SEED_DEMO_ADMIN=false`).

### Commands Reference

| Command | Purpose |
| :--- | :--- |
| `python app.py` | Start Flask web app + SQLite API on `http://127.0.0.1:5000` |
| `python promote_admin.py student@college.edu` | Promote an existing student account to `admin` |
| `python -m unittest discover -s tests -v` | Run automated Python API & DB tests |

---

## 2. Inspecting the SQLite Database

The database lives in **`data/canteen.db`**:
- **VS Code**: Open `data/canteen.db` with **SQLite Viewer** or **SQLite3 Editor** to inspect `profiles`, `menu_items`, `orders`, and `order_items`.
- **Standalone GUI**: Open `data/canteen.db` in **DB Browser for SQLite**.
- **Schema file**: [sqlite/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/schema.sql) defines all 4 tables, foreign keys, `CHECK` constraints, and indexes.

---

## 3. Files & Architecture

```text
Browser (templates/index.html + static/styles.css + static/app.js)
   ──fetch('/api/...')──► Flask (app.py) ──► db.py ──► data/canteen.db (SQLite)
```

- **Backend**:
  - [app.py](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/app.py) — Serves `templates/index.html` and JSON endpoints (`/api/health`, `/api/auth/*`, `/api/menu`, `/api/menu/popular`, `/api/orders`, `/api/orders/<id>/cancel`, `/api/admin/orders`, `/api/admin/menu`).
  - [db.py](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/db.py) — Opens SQLite (`WAL` + `foreign_keys = ON`), initializes schema & seed rows, provides `hash_password` / `verify_password` (`hashlib.scrypt`).
  - [promote_admin.py](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/promote_admin.py) — CLI helper to promote an account to `admin`.
  - [tests/test_app.py](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/tests/test_app.py) — Automated `unittest` suite against isolated temporary SQLite databases.
- **Frontend**:
  - [templates/index.html](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/templates/index.html) — Minimal HTML entry page.
  - [static/styles.css](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/static/styles.css) — Approved design tokens (`brioche #F6F0E6`, `surface #FFFFFF`, `flame #651A19`, `heat #CA3732`, `mustard #F2BC45`, `orange #E5883C`) and responsive desktop/mobile layout.
  - [static/app.js](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/static/app.js) — Student Menu, Cart (`localStorage` IDs/quantities + 200-char note), My Orders (pending-only cancel + 15s polling), Auth (Login / Signup / Guest), and Staff Admin Orders Queue + Menu CRUD.
  - `static/images/menu/` — 5 static local dish photos.

---

## 4. Architecture Decision Records

- [ADR-001: Local SQLite for Lab Reliability](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/docs/decisions/ADR-001-sqlite-over-cloud-supabase.md)
- [ADR-002: Python Flask + Plain HTML/CSS/JS + Local SQLite for Lab Deployment](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/docs/decisions/ADR-002-python-flask-vanilla-js-for-lab.md)
