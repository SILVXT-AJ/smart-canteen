# Smart Canteen Management System

Offline-ready Smart Canteen web app built with **Python Flask**, **plain HTML/CSS/JS**, and **local SQLite** (`data/canteen.db`) for reliable college lab deployment.

*(The earlier React + Vite + Node.js implementation is preserved on branch `archive/react-node`.)*

## Features
- **Student**: Sign up, log in, or continue as a guest student; browse and search the menu; filter by category; view Popular This Week; add/adjust quantities (1–20) with `localStorage` cart persistence and an optional 200-character order note; place orders with server-calculated totals; track My Orders and cancel `pending` orders.
- **Staff Admin**: Manage live incoming orders (`pending -> preparing -> ready -> completed` or `cancelled`), create/edit/delete menu dishes, and toggle item availability.

## Quick Start

```bash
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`. See [setup.md](file:///c:/Users/Silvest%20AJ/Documents/smart-canteen/setup.md) for virtual environment setup, database inspection, admin promotion, and test commands.

## Tests

```bash
python -m unittest discover -s tests -v
```
