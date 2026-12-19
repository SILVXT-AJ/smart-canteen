# ADR-002: Python Flask + Plain HTML/CSS/JS + Local SQLite for Lab Deployment

## Status
Accepted (supersedes the React + Vite + Node.js runtime from ADR-001; prior code archived on git branch `archive/react-node`)

## Date
2026-12-19

## Context
College lab PCs cannot install Node.js/React toolchains (`npm`, Vite), while Python 3 and `pip` are available. The app still needs to run completely offline with dynamic database-backed accounts, menu management, cart checkout, and order queues inspectable in SQLite.

## Decision
Replace the Node.js + Vite + React runtime on `main` with:
- **Backend (`app.py`, `db.py`, `promote_admin.py`)**: Python 3 + `Flask` (`requirements.txt`), Python built-in `sqlite3`, `hashlib.scrypt`, and `hmac` SHA-256 signed `HttpOnly` session cookies (`sc_session`).
- **Database (`data/canteen.db`)**: Standard local SQLite initialized from [sqlite/schema.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/schema.sql) and [sqlite/seed.sql](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/sqlite/seed.sql).
- **Frontend (`templates/index.html`, `static/styles.css`, `static/app.js`)**: Single-page vanilla HTML/CSS/JS shell served directly by Flask with no build step, reusing all visual tokens in `static/styles.css` and dish images in `static/images/menu/`.

## Alternatives Considered

### Keep React + Node.js
- Blocked by college lab software restrictions (`node` / `npm` unavailable).

### Cloud SQLite (Turso / libSQL)
- Adds external token/network dependencies; unnecessary when normal local `sqlite3` works offline out of the box with zero extra packages.

## Consequences
- Lab setup requires only `pip install -r requirements.txt` and `python app.py`, then opening `http://127.0.0.1:5000`.
- No frontend compilation or Node toolchain is required.
- Live order updates in `static/app.js` use manual refresh plus 15-second polling on active student/admin views.
- The earlier React + Node.js implementation remains preserved on branch `archive/react-node`.
