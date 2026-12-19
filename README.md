# Smart Canteen Management System

Offline-ready campus canteen ordering and kitchen queue app built with **React + Vite**, **Tailwind CSS**, and a zero-dependency **Node HTTP + SQLite (`node:sqlite`)** backend.

## Quick Start

Requires **Node.js 22.13+** (verified on Node `v25.8.2`).

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. `data/canteen.db` is created and seeded automatically on first startup.

## Roles & Accounts

- **Student:** Sign up at `/signup` or use **Continue as guest** on `/login` for a temporary 2-hour session.
- **Staff Admin (local demo):** `admin@canteen.local` / `admin1234` (auto-seeded when `NODE_ENV !== 'production'` and `SEED_DEMO_ADMIN !== 'false'`).
- **Promote any existing student to admin:**
  ```bash
  npm run admin:promote -- someone@college.edu
  ```

## Scripts

- `npm run dev` — Run SQLite API (`127.0.0.1:3001`) + Vite (`localhost:5173`)
- `npm run admin:promote -- <email>` — Grant `admin` role in `data/canteen.db`
- `npm test` — Run API, CLI, and utility unit tests (`node --test`)
- `npm run lint` — Run ESLint
- `npm run build` — Build production frontend bundle (`dist/`)

See [setup.md](setup.md) for architecture details and database inspection notes.
