import base64
import csv
import hashlib
import hmac
import io
import json
import os
import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone
from functools import wraps
from pathlib import Path

from flask import Flask, g, jsonify, make_response, render_template, request

from db import DEFAULT_DB_PATH, get_connection, hash_password, init_db, verify_password

ROOT_DIR = Path(__file__).resolve().parent
COOKIE_NAME = "sc_session"
SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

ALLOWED_TRANSITIONS = {
    "pending": {"preparing", "cancelled"},
    "preparing": {"ready", "cancelled"},
    "ready": {"completed"},
    "completed": set(),
    "cancelled": set(),
}


def load_dotenv(env_path: Path) -> None:
    """Load simple KEY=VALUE lines from .env without overriding existing environment vars."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


def load_session_secret() -> str:
    """Return SESSION_SECRET from env or persist a local dev secret in .tmp/."""
    env_secret = os.environ.get("SESSION_SECRET", "").strip()
    if env_secret:
        return env_secret

    secret_file = ROOT_DIR / ".tmp" / "session-secret"
    try:
        if secret_file.is_file():
            stored = secret_file.read_text(encoding="utf-8").strip()
            if stored:
                return stored
        generated = secrets.token_hex(32)
        secret_file.parent.mkdir(parents=True, exist_ok=True)
        secret_file.write_text(generated, encoding="utf-8")
        return generated
    except OSError:
        return secrets.token_hex(32)


def sign_session(user_id: str, secret: str) -> str:
    payload = json.dumps({"sub": user_id, "exp": int(time.time()) + SESSION_TTL_SECONDS}).encode("utf-8")
    b64 = base64.urlsafe_b64encode(payload).decode("ascii").rstrip("=")
    sig = hmac.new(secret.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode("ascii").rstrip("=")
    return f"{b64}.{sig_b64}"


def verify_session(token: str | None, secret: str) -> str | None:
    if not token or "." not in token:
        return None
    b64, sig_b64 = token.split(".", 1)
    if not b64 or not sig_b64:
        return None
    try:
        expected_sig = hmac.new(secret.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).digest()
        padded_sig = sig_b64 + "=" * (-len(sig_b64) % 4)
        actual_sig = base64.urlsafe_b64decode(padded_sig.encode("ascii"))
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
        padded_payload = b64 + "=" * (-len(b64) % 4)
        data = json.loads(base64.urlsafe_b64decode(padded_payload.encode("ascii")).decode("utf-8"))
        if not data.get("sub") or int(data.get("exp", 0)) < int(time.time()):
            return None
        return str(data["sub"])
    except (ValueError, KeyError, TypeError):
        return None


def map_menu_item(row) -> dict:
    item = {
        "id": row["id"],
        "name": row["name"],
        "description": row["description"],
        "price": float(row["price"]),
        "category": row["category"],
        "image_url": row["image_url"],
        "is_veg": bool(row["is_veg"]),
        "is_available": bool(row["is_available"]),
    }
    if "times_ordered" in row.keys():
        item["times_ordered"] = int(row["times_ordered"])
    return item


def map_orders(conn, order_rows) -> list[dict]:
    results = []
    for order in order_rows:
        items = conn.execute(
            "SELECT id, item_name, unit_price, quantity FROM order_items WHERE order_id = ?",
            (order["id"],),
        ).fetchall()
        entry = {
            "id": order["id"],
            "order_number": int(order["order_number"]),
            "status": order["status"],
            "total": float(order["total"]),
            "note": order["note"] or None,
            "created_at": order["created_at"],
            "order_items": [
                {
                    "id": line["id"],
                    "item_name": line["item_name"],
                    "unit_price": float(line["unit_price"]),
                    "quantity": int(line["quantity"]),
                }
                for line in items
            ],
        }
        if "customer_name" in order.keys():
            entry["customer_name"] = order["customer_name"]
        if "customer_email" in order.keys():
            entry["customer_email"] = order["customer_email"]
        results.append(entry)
    return results


def create_app(db_path: Path | str | None = None, session_secret: str | None = None) -> Flask:
    load_dotenv(ROOT_DIR / ".env")
    resolved_db = init_db(db_path or DEFAULT_DB_PATH)
    secret = session_secret or load_session_secret()

    app = Flask(__name__, static_folder="static", template_folder="templates")
    app.config["DB_PATH"] = resolved_db

    def get_db():
        if "db" not in g:
            g.db = get_connection(app.config["DB_PATH"])
        return g.db

    @app.teardown_appcontext
    def close_db(_exc):
        conn = g.pop("db", None)
        if conn is not None:
            conn.close()

    def current_user() -> dict | None:
        token = request.cookies.get(COOKIE_NAME)
        user_id = verify_session(token, secret)
        if not user_id:
            return None
        row = get_db().execute(
            "SELECT id, email, full_name, role FROM profiles WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row else None

    def set_session_cookie(resp, user_id: str):
        resp.set_cookie(
            COOKIE_NAME,
            sign_session(user_id, secret),
            max_age=SESSION_TTL_SECONDS,
            httponly=True,
            samesite="Lax",
            path="/",
        )
        return resp

    def require_auth(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = current_user()
            if not user:
                return jsonify({"error": "Not signed in"}), 401
            return fn(user, *args, **kwargs)

        return wrapper

    def require_admin(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = current_user()
            if not user:
                return jsonify({"error": "Not signed in"}), 401
            if user["role"] != "admin":
                return jsonify({"error": "Admin access required"}), 403
            return fn(user, *args, **kwargs)

        return wrapper

    @app.get("/")
    @app.get("/login")
    @app.get("/signup")
    @app.get("/cart")
    @app.get("/orders")
    @app.get("/admin/orders")
    @app.get("/admin/menu")
    @app.get("/counter")
    def index_page():
        return render_template("index.html")

    @app.get("/api/counter")
    def counter_board():
        conn = get_db()
        rows = conn.execute(
            """
            SELECT o.order_number, o.status, o.updated_at,
                   COALESCE(SUM(oi.quantity), 0) AS item_count
            FROM orders o
            LEFT JOIN order_items oi ON oi.order_id = o.id
            WHERE o.status IN ('preparing', 'ready')
            GROUP BY o.id
            ORDER BY o.updated_at DESC, o.order_number DESC
            LIMIT 24
            """
        ).fetchall()
        return jsonify(
            [
                {
                    "order_number": int(r["order_number"]),
                    "status": r["status"],
                    "item_count": int(r["item_count"]),
                    "updated_at": r["updated_at"],
                }
                for r in rows
            ]
        )

    @app.get("/api/health")
    def health():
        return jsonify({"ok": True})

    @app.get("/api/auth/me")
    def auth_me():
        return jsonify({"user": current_user()})

    @app.post("/api/auth/logout")
    def auth_logout():
        resp = make_response(jsonify({"ok": True}), 200)
        resp.delete_cookie(COOKIE_NAME, path="/")
        return resp

    @app.post("/api/auth/signup")
    def auth_signup():
        body = request.get_json(silent=True) or {}
        email = str(body.get("email") or "").strip().lower()
        password = str(body.get("password") or "")
        full_name = str(body.get("fullName") or body.get("full_name") or "").strip()

        if not full_name:
            return jsonify({"error": "Enter your full name."}), 400
        if not email or "@" not in email:
            return jsonify({"error": "Enter a valid email address."}), 400
        if len(password) < 6:
            return jsonify({"error": "Password must be at least 6 characters."}), 400

        conn = get_db()
        if conn.execute("SELECT 1 FROM profiles WHERE email = ?", (email,)).fetchone():
            return jsonify({"error": "An account with this email already exists."}), 409

        user_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        # Public signup always enforces student role.
        conn.execute(
            "INSERT INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (user_id, email, hash_password(password), full_name, "student", now),
        )
        conn.commit()

        user = {"id": user_id, "email": email, "full_name": full_name, "role": "student"}
        return set_session_cookie(make_response(jsonify({"user": user}), 201), user_id)

    @app.post("/api/auth/login")
    def auth_login():
        body = request.get_json(silent=True) or {}
        email = str(body.get("email") or "").strip().lower()
        password = str(body.get("password") or "")

        row = get_db().execute(
            "SELECT id, email, password_hash, full_name, role FROM profiles WHERE email = ?",
            (email,),
        ).fetchone()
        if not row or not verify_password(password, row["password_hash"]):
            return jsonify({"error": "Invalid login credentials"}), 401

        user = {
            "id": row["id"],
            "email": row["email"],
            "full_name": row["full_name"],
            "role": row["role"],
        }
        return set_session_cookie(make_response(jsonify({"user": user}), 200), row["id"])

    @app.post("/api/auth/guest")
    def auth_guest():
        conn = get_db()
        user_id = str(uuid.uuid4())
        short_tag = secrets.token_hex(4)
        email = f"guest-{short_tag}@guest.canteen.local"
        full_name = f"Guest Student"
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            "INSERT INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (user_id, email, hash_password(secrets.token_hex(16)), full_name, "student", now),
        )
        conn.commit()
        user = {"id": user_id, "email": email, "full_name": full_name, "role": "student"}
        return set_session_cookie(make_response(jsonify({"user": user}), 201), user_id)

    @app.get("/api/menu")
    @require_auth
    def get_menu(_user):
        rows = get_db().execute(
            "SELECT id, name, description, price, category, image_url, is_veg, is_available FROM menu_items ORDER BY category ASC, name ASC"
        ).fetchall()
        return jsonify([map_menu_item(r) for r in rows])

    @app.get("/api/menu/popular")
    @require_auth
    def get_popular(_user):
        try:
            days = min(max(int(request.args.get("days", 7)), 1), 365)
        except ValueError:
            days = 7
        try:
            limit = min(max(int(request.args.get("limit", 8)), 1), 24)
        except ValueError:
            limit = 8

        since_iso = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        rows = get_db().execute(
            """
            SELECT m.id, m.name, m.description, m.price, m.category, m.image_url, m.is_veg, m.is_available,
                   SUM(oi.quantity) AS times_ordered
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            JOIN menu_items m ON m.id = oi.menu_item_id
            WHERE o.status <> 'cancelled'
              AND o.created_at >= ?
              AND m.is_available = 1
            GROUP BY m.id
            ORDER BY times_ordered DESC, m.name ASC
            LIMIT ?
            """,
            (since_iso, limit),
        ).fetchall()
        return jsonify([map_menu_item(r) for r in rows])

    @app.post("/api/orders")
    @require_auth
    def place_order(user):
        body = request.get_json(silent=True) or {}
        raw_items = body.get("items")
        if not isinstance(raw_items, list) or len(raw_items) == 0:
            return jsonify({"error": "Cart is empty"}), 400

        clean_note = str(body.get("note") or "").strip()[:200]
        grouped: dict[str, int] = {}

        for entry in raw_items:
            if not isinstance(entry, dict):
                return jsonify({"error": "Invalid quantity"}), 400
            item_id = entry.get("menu_item_id")
            qty = entry.get("quantity")
            if not isinstance(item_id, str) or isinstance(qty, bool) or not isinstance(qty, int):
                return jsonify({"error": "Invalid quantity"}), 400
            if qty < 1 or qty > 20:
                return jsonify({"error": "Invalid quantity"}), 400
            next_qty = grouped.get(item_id, 0) + qty
            if next_qty > 20:
                return jsonify({"error": "Invalid quantity"}), 400
            grouped[item_id] = next_qty

        conn = get_db()
        try:
            conn.execute("BEGIN IMMEDIATE")
            total = 0.0
            lines = []
            for item_id, qty in grouped.items():
                item = conn.execute(
                    "SELECT id, name, price, is_available FROM menu_items WHERE id = ?",
                    (item_id,),
                ).fetchone()
                if not item or item["is_available"] != 1:
                    conn.execute("ROLLBACK")
                    return jsonify({"error": "An item is no longer available"}), 400
                unit_price = float(item["price"])
                total += unit_price * qty
                lines.append((item["id"], item["name"], unit_price, qty))

            total = round(total, 2)
            order_id = str(uuid.uuid4())
            now = datetime.now(timezone.utc).isoformat()
            order_number = conn.execute(
                "SELECT COALESCE(MAX(order_number), 0) + 1 FROM orders"
            ).fetchone()[0]

            conn.execute(
                "INSERT INTO orders (id, order_number, user_id, status, total, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (order_id, order_number, user["id"], "pending", total, clean_note, now, now),
            )
            for menu_id, name, unit_price, qty in lines:
                conn.execute(
                    "INSERT INTO order_items (id, order_id, menu_item_id, item_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?, ?)",
                    (str(uuid.uuid4()), order_id, menu_id, name, unit_price, qty),
                )
            conn.commit()
            return jsonify({"id": order_id}), 201
        except Exception:
            conn.rollback()
            return jsonify({"error": "Could not place order"}), 500

    @app.get("/api/orders")
    @require_auth
    def my_orders(user):
        conn = get_db()
        rows = conn.execute(
            "SELECT id, order_number, status, total, note, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC, order_number DESC",
            (user["id"],),
        ).fetchall()
        return jsonify(map_orders(conn, rows))

    @app.post("/api/orders/<order_id>/cancel")
    @require_auth
    def cancel_order(user, order_id: str):
        conn = get_db()
        now = datetime.now(timezone.utc).isoformat()
        cur = conn.execute(
            "UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ? AND user_id = ? AND status = 'pending'",
            (now, order_id, user["id"]),
        )
        conn.commit()
        if cur.rowcount == 0:
            return jsonify({"error": "Order cannot be cancelled"}), 400
        return jsonify({"ok": True})

    # --- Staff Admin Endpoints ---

    @app.get("/api/admin/orders")
    @require_admin
    def admin_orders(_admin):
        status_filter = str(request.args.get("status") or "").strip().lower()
        conn = get_db()
        if status_filter and status_filter in ALLOWED_TRANSITIONS:
            rows = conn.execute(
                """
                SELECT o.id, o.order_number, o.status, o.total, o.note, o.created_at, o.updated_at,
                       p.full_name AS customer_name, p.email AS customer_email
                FROM orders o
                JOIN profiles p ON p.id = o.user_id
                WHERE o.status = ?
                ORDER BY o.created_at DESC, o.order_number DESC
                """,
                (status_filter,),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT o.id, o.order_number, o.status, o.total, o.note, o.created_at, o.updated_at,
                       p.full_name AS customer_name, p.email AS customer_email
                FROM orders o
                JOIN profiles p ON p.id = o.user_id
                ORDER BY o.created_at DESC, o.order_number DESC
                """
            ).fetchall()
        return jsonify(map_orders(conn, rows))

    @app.get("/api/admin/summary")
    @require_admin
    def admin_summary(_admin):
        conn = get_db()
        today_prefix = datetime.now(timezone.utc).date().isoformat() + "%"
        stats = conn.execute(
            """
            SELECT
              COALESCE(SUM(CASE WHEN created_at LIKE ? AND status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue_today,
              SUM(CASE WHEN created_at LIKE ? AND status = 'completed' THEN 1 ELSE 0 END) AS completed_today,
              SUM(CASE WHEN created_at LIKE ? AND status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_today,
              SUM(CASE WHEN status IN ('pending', 'preparing', 'ready') THEN 1 ELSE 0 END) AS active_count
            FROM orders
            """,
            (today_prefix, today_prefix, today_prefix),
        ).fetchone()

        top_row = conn.execute(
            """
            SELECT oi.item_name AS name, SUM(oi.quantity) AS quantity
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE o.created_at LIKE ? AND o.status != 'cancelled'
            GROUP BY oi.item_name
            ORDER BY quantity DESC, oi.item_name ASC
            LIMIT 1
            """,
            (today_prefix,),
        ).fetchone()

        batch_rows = conn.execute(
            """
            SELECT oi.item_name, SUM(oi.quantity) AS quantity
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE o.status IN ('pending', 'preparing')
            GROUP BY oi.item_name
            ORDER BY quantity DESC, oi.item_name ASC
            """
        ).fetchall()

        return jsonify(
            {
                "revenue_today": round(float(stats["revenue_today"] or 0), 2),
                "completed_today": int(stats["completed_today"] or 0),
                "cancelled_today": int(stats["cancelled_today"] or 0),
                "active_count": int(stats["active_count"] or 0),
                "top_dish": (
                    {"name": top_row["name"], "quantity": int(top_row["quantity"])}
                    if top_row
                    else None
                ),
                "prep_batches": [
                    {"item_name": r["item_name"], "quantity": int(r["quantity"])}
                    for r in batch_rows
                ],
            }
        )

    @app.get("/api/admin/orders.csv")
    @require_admin
    def admin_orders_csv(_admin):
        def csv_safe(val) -> str:
            text = str(val or "")
            return f"'{text}" if text.startswith(("=", "+", "-", "@", "\t", "\r")) else text

        conn = get_db()
        rows = conn.execute(
            """
            SELECT o.id, o.order_number, o.status, o.total, o.note, o.created_at,
                   p.full_name AS customer_name, p.email AS customer_email
            FROM orders o
            JOIN profiles p ON p.id = o.user_id
            ORDER BY o.created_at DESC, o.order_number DESC
            """
        ).fetchall()
        mapped = map_orders(conn, rows)

        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(
            ["order_number", "status", "total", "items", "note", "customer_name", "customer_email", "created_at"]
        )
        for o in mapped:
            items_str = "; ".join(f"{l['quantity']}x {l['item_name']}" for l in o["order_items"])
            writer.writerow(
                [
                    o["order_number"],
                    o["status"],
                    f"{o['total']:.2f}",
                    csv_safe(items_str),
                    csv_safe(o["note"]),
                    csv_safe(o.get("customer_name")),
                    csv_safe(o.get("customer_email")),
                    o["created_at"],
                ]
            )

        resp = make_response(buf.getvalue(), 200)
        resp.headers["Content-Type"] = "text/csv; charset=utf-8"
        resp.headers["Content-Disposition"] = 'attachment; filename="canteen-orders.csv"'
        return resp

    @app.post("/api/admin/demo-orders")
    @require_admin
    def admin_seed_demo_orders(_admin):
        conn = get_db()
        items = conn.execute(
            "SELECT id, name, price FROM menu_items WHERE is_available = 1 ORDER BY category, name LIMIT 3"
        ).fetchall()
        if not items:
            return jsonify({"error": "No available menu items to seed orders."}), 400

        demo_email = "demo.student@canteen.local"
        demo_row = conn.execute("SELECT id FROM profiles WHERE email = ?", (demo_email,)).fetchone()
        now_dt = datetime.now(timezone.utc)

        try:
            conn.execute("BEGIN IMMEDIATE")
            if demo_row:
                student_id = demo_row["id"]
            else:
                student_id = str(uuid.uuid4())
                conn.execute(
                    "INSERT INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, 'student', ?)",
                    (student_id, demo_email, hash_password(secrets.token_hex(12)), "Demo Student", now_dt.isoformat()),
                )

            next_num = conn.execute("SELECT COALESCE(MAX(order_number), 0) + 1 FROM orders").fetchone()[0]
            specs = [
                ("pending", (now_dt - timedelta(minutes=7)).isoformat(), "Extra crispy please", [(items[0], 2)]),
                ("preparing", (now_dt - timedelta(minutes=3)).isoformat(), "Less spicy", [(items[min(1, len(items) - 1)], 1), (items[0], 1)]),
                ("ready", (now_dt - timedelta(minutes=1)).isoformat(), "", [(items[-1], 2)]),
            ]
            for idx, (status, ts, note, lines) in enumerate(specs):
                oid = str(uuid.uuid4())
                total = round(sum(float(m["price"]) * qty for m, qty in lines), 2)
                conn.execute(
                    "INSERT INTO orders (id, order_number, user_id, status, total, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (oid, next_num + idx, student_id, status, total, note, ts, now_dt.isoformat()),
                )
                for m, qty in lines:
                    conn.execute(
                        "INSERT INTO order_items (id, order_id, menu_item_id, item_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?, ?)",
                        (str(uuid.uuid4()), oid, m["id"], m["name"], float(m["price"]), qty),
                    )
            conn.commit()
            return jsonify({"created": len(specs)}), 201
        except Exception:
            conn.rollback()
            return jsonify({"error": "Could not seed demo orders."}), 500

    @app.patch("/api/admin/orders/<order_id>/status")
    @require_admin
    def admin_update_order_status(_admin, order_id: str):
        body = request.get_json(silent=True) or {}
        next_status = str(body.get("status") or "").strip().lower()
        if next_status not in ALLOWED_TRANSITIONS:
            return jsonify({"error": "Invalid order status"}), 400

        conn = get_db()
        row = conn.execute("SELECT status FROM orders WHERE id = ?", (order_id,)).fetchone()
        if not row:
            return jsonify({"error": "Order not found"}), 404

        if next_status not in ALLOWED_TRANSITIONS.get(row["status"], set()):
            return jsonify({"error": f"Cannot move order from {row['status']} to {next_status}"}), 400

        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            "UPDATE orders SET status = ?, updated_at = ? WHERE id = ?",
            (next_status, now, order_id),
        )
        conn.commit()
        return jsonify({"ok": True, "status": next_status})

    @app.post("/api/admin/menu")
    @require_admin
    def admin_create_menu(_admin):
        body = request.get_json(silent=True) or {}
        name = str(body.get("name") or "").strip()
        description = str(body.get("description") or "").strip()
        category = str(body.get("category") or "General").strip() or "General"
        image_url = str(body.get("image_url") or "").strip() or None
        try:
            price = round(float(body.get("price")), 2)
        except (TypeError, ValueError):
            return jsonify({"error": "Enter a valid price."}), 400

        if not name:
            return jsonify({"error": "Dish name is required."}), 400
        if price < 0:
            return jsonify({"error": "Price cannot be negative."}), 400

        is_veg = 1 if body.get("is_veg", True) else 0
        is_available = 1 if body.get("is_available", True) else 0
        item_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()

        conn = get_db()
        conn.execute(
            "INSERT INTO menu_items (id, name, description, price, category, image_url, is_veg, is_available, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (item_id, name, description, price, category, image_url, is_veg, is_available, now),
        )
        conn.commit()
        created = conn.execute(
            "SELECT id, name, description, price, category, image_url, is_veg, is_available FROM menu_items WHERE id = ?",
            (item_id,),
        ).fetchone()
        return jsonify(map_menu_item(created)), 201

    @app.patch("/api/admin/menu/<item_id>")
    @require_admin
    def admin_update_menu(_admin, item_id: str):
        body = request.get_json(silent=True) or {}
        conn = get_db()
        existing = conn.execute("SELECT * FROM menu_items WHERE id = ?", (item_id,)).fetchone()
        if not existing:
            return jsonify({"error": "Menu item not found"}), 404

        name = str(body.get("name", existing["name"])).strip()
        if not name:
            return jsonify({"error": "Dish name is required."}), 400
        description = str(body.get("description", existing["description"])).strip()
        category = str(body.get("category", existing["category"])).strip() or "General"
        image_url = body.get("image_url", existing["image_url"])
        image_url = str(image_url).strip() or None if image_url is not None else None

        try:
            price = round(float(body.get("price", existing["price"])), 2)
        except (TypeError, ValueError):
            return jsonify({"error": "Enter a valid price."}), 400
        if price < 0:
            return jsonify({"error": "Price cannot be negative."}), 400

        is_veg = 1 if body.get("is_veg", bool(existing["is_veg"])) else 0
        is_available = 1 if body.get("is_available", bool(existing["is_available"])) else 0

        conn.execute(
            "UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_veg = ?, is_available = ? WHERE id = ?",
            (name, description, price, category, image_url, is_veg, is_available, item_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT id, name, description, price, category, image_url, is_veg, is_available FROM menu_items WHERE id = ?",
            (item_id,),
        ).fetchone()
        return jsonify(map_menu_item(updated))

    @app.delete("/api/admin/menu/<item_id>")
    @require_admin
    def admin_delete_menu(_admin, item_id: str):
        conn = get_db()
        cur = conn.execute("DELETE FROM menu_items WHERE id = ?", (item_id,))
        conn.commit()
        if cur.rowcount == 0:
            return jsonify({"error": "Menu item not found"}), 404
        return jsonify({"ok": True})

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT") or os.environ.get("FLASK_PORT") or 5000)
    app.run(host="127.0.0.1", port=port, debug=True)
