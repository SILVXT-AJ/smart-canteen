# Smart Canteen Management System: Initial Setup PRD

Owner: Silvest Arockia Joshua R (BCA, 2026-2027) | Version 1.0 | 25 November 2026 | Status: Ready to build

## 1. Overview

Smart Canteen Management System is a web app that lets students browse a canteen menu, place orders from their phones, and watch the order status update live, while canteen staff manage the menu and process incoming orders. This document covers the **initial setup stage**: everything needed to get a working, secure, version-controlled foundation on the laptop before feature work begins.

## 2. Problem and Goals

**Problem:** Canteen ordering is usually done by queueing and shouting orders. This causes long waits, missed orders and no visibility on when food is ready.

**Goals of the initial setup stage**

- A React + Vite project running on the laptop with Tailwind CSS styling
- A Supabase project connected through environment variables
- The full database schema, Row Level Security and the signup trigger in place
- A first successful read from Supabase in the browser
- The repo pushed to GitHub and proven to clone and run on a lab PC
- An architecture.md started, so any AI agent or teammate can follow the plan

**Non-goals for this stage**

- Building student or admin feature screens (they come in later sessions)
- Payments, AI features, delivery tracking, notifications

## 3. Users and Roles

| Role | Description | Access |
| --- | --- | --- |
| Student | Customer who orders food | Reads menu, creates and views own orders |
| Admin | Canteen staff | Manages menu, views all orders, updates order status |

Everyone who signs up becomes a student by default. The first admin is promoted manually in the database. The role is never chosen from the frontend.

## 4. Tech Stack

- **Frontend:** React (Vite), React Router, Tailwind CSS
- **Backend as a service:** Supabase (Auth, Postgres, Realtime)
- **Version control:** Git and GitHub
- **Tooling:** Node.js 18+ (20+ preferred), npm, VS Code, Antigravity as the AI coding agent
- **Hosting (later session):** Vercel or Netlify for the frontend

## 5. Initial Setup Requirements

### 5.1 Project scaffold

- Create the project with `npm create vite@latest smart-canteen -- --template react`
- The dev server runs with `npm run dev` and shows the starter page without console errors
- Initialize Git and make a first commit

### 5.2 Tailwind CSS

- Tailwind installed and configured so utility classes render correctly
- Base font set to Inter, page background set to a warm off-white (`#FAF8F5`)

### 5.3 Supabase project and connection

- Create a Supabase project and note the Project URL and anon key
- Install `@supabase/supabase-js`
- Create `src/lib/supabase.js` exporting a single reusable client
- Store credentials in `.env` using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Provide a `.env.example` with empty values; `.env` is listed in `.gitignore`

### 5.4 Database schema

Tables, created through the Supabase SQL Editor:

- `profiles`: id (linked to auth user), full\_name, role (student or admin), created\_at
- `menu_items`: id, name, description, price, category, image\_url, is\_available, created\_at
- `orders`: id, order\_number (identity), user\_id, status, total, note, created\_at, updated\_at
- `order_items`: id, order\_id, menu\_item\_id, item\_name, unit\_price, quantity

Supporting objects:

- Enums `user_role` (student, admin) and `order_status` (pending, preparing, ready, completed, cancelled)
- Trigger that creates a profile row on signup with the role fixed to student
- Helper function `is_admin()` used by the policies
- Trigger that keeps `orders.updated_at` fresh
- Indexes on `orders(user_id, created_at)`, `orders(status)` and `order_items(order_id)`
- Realtime enabled on the `orders` table

Relationships: auth user to profile (1:1), profile to orders (1:many), order to order\_items (1:many), menu item to order\_items (1:many). Item name and unit price are copied into `order_items` so old orders stay correct if the menu changes.

### 5.5 Row Level Security

RLS is enabled on every table.

- **profiles:** a user reads their own row; admins read all
- **menu\_items:** any signed-in user reads; only admins insert, update or delete
- **orders:** students read and create only their own orders (status must start as pending); admins read all and update status
- **order\_items:** students read and insert only for their own orders; admins read all

### 5.6 Folder structure

```
src/
  lib/supabase.js
  context/AuthContext.jsx, CartContext.jsx
  components/
  pages/
    Login.jsx, Signup.jsx, Menu.jsx, Cart.jsx, MyOrders.jsx
    admin/AdminOrders.jsx, AdminMenu.jsx
  App.jsx, main.jsx
```

Only the folders and empty placeholder files are needed at this stage.

### 5.7 GitHub and lab workflow

- Create a GitHub repository and push the project
- Clone the repo on a lab PC, run `npm install`, add `.env` manually, and run `npm run dev`
- Make a small change, commit and push from the lab PC to confirm work can be saved

## 6. Security Requirements

- Only the Supabase **anon key** is used in the frontend; the service role key is never used or stored in the project
- `.env` is never committed to GitHub
- RLS is enabled on every table before any feature code is written
- Roles are assigned only in the database, never from client input
- On shared lab PCs: sign out of GitHub and Supabase after each session, clear saved browser passwords and delete `.env` if the PC is shared

## 7. Design Direction

- Minimal, calm and comfortable, with soft cards, generous spacing and rounded corners
- Palette: warm off-white background, white cards with stone borders, emerald as the single primary accent
- Status colors: pending amber, preparing sky, ready emerald, completed stone, cancelled rose
- Mobile-first layout; only subtle hover and color transitions, no heavy animations

## 8. Acceptance Criteria for the Initial Setup Stage

The stage is complete when all of these are true:

- The app runs on the laptop with no console errors
- Tailwind classes visibly style the page
- `.env` is created, ignored by Git, and `.env.example` is committed
- All four tables, the trigger, the policies and Realtime exist in Supabase
- A test read of `menu_items` returns the seeded rows in the browser
- A test signup creates a matching row in `profiles` with the role student
- The repo is on GitHub, and a fresh clone runs on a lab PC after adding `.env`
- architecture.md exists with the stack, schema summary, security rules and lab constraints

## 9. Session Plan (10 Lab Sessions)

1. Project setup, Tailwind, folder structure, GitHub
2. Supabase setup, tables, RLS, connection test
3. Authentication and roles
4. Menu display (student)
5. Admin menu management (add, edit, delete)
6. Cart and placing orders
7. Admin order dashboard
8. Real-time order status
9. Security review, validation and error handling
10. Testing, polish, deployment and documentation

The initial setup stage in this PRD covers sessions 1 and 2, built on the laptop first, then verified once in the lab.

## 10. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Lab network blocks Supabase or GitHub | Test access early with the lab check; keep a local copy of the project on a pen drive as a fallback |
| Lab PC has an old Node version | Check `node -v` first; use a portable Node install if needed |
| RLS blocks queries and returns empty results | Test each policy with a student and an admin account; check the console and Network tab |
| Scope grows beyond 10 sessions | Keep out-of-scope items out; finish each session's verify checklist before moving on |
| Secrets leak to GitHub | `.env` in `.gitignore` from the first commit; commit only `.env.example` |

## 11. Out of Scope

- Online payments
- AI features or chatbots
- Delivery tracking
- Email or SMS notifications
- Native mobile app

## 12. Open Questions

- Which lab PC operating system and Node version will be available?
- Will menu item images be stored as URLs only, or uploaded to Supabase Storage in a later session?
- Which hosting platform will be used for the final demo?
