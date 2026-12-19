import hashlib
import hmac
import os
import secrets
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = ROOT_DIR / "data" / "canteen.db"
SCHEMA_PATH = ROOT_DIR / "sqlite" / "schema.sql"
SEED_PATH = ROOT_DIR / "sqlite" / "seed.sql"

DEMO_ADMIN_ID = "00000000-0000-4000-8000-000000000001"
DEMO_ADMIN_EMAIL = "admin@canteen.local"


def hash_password(password: str) -> str:
    """Hash a password with a per-user random salt using scrypt."""
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=64,
    ).hex()
    return f"{salt}:{derived}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored salt:hash string in constant time."""
    parts = str(stored_hash or "").split(":", 1)
    if len(parts) != 2 or not parts[0] or not parts[1]:
        return False
    salt, expected_hex = parts
    try:
        expected = bytes.fromhex(expected_hex)
    except ValueError:
        return False
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=64,
    )
    return len(derived) == len(expected) and hmac.compare_digest(derived, expected)


def get_connection(db_path: Path | str = DEFAULT_DB_PATH) -> sqlite3.Connection:
    """Open a SQLite connection with foreign keys enabled and dict-like rows."""
    conn = sqlite3.connect(str(db_path), timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    if str(db_path) != ":memory:":
        conn.execute("PRAGMA journal_mode = WAL;")
    return conn


def init_db(db_path: Path | str = DEFAULT_DB_PATH) -> Path:
    """Create schema tables, seed sample menu items, and ensure a demo admin exists."""
    target = Path(db_path)
    target.parent.mkdir(parents=True, exist_ok=True)

    conn = get_connection(target)
    try:
        with conn:
            conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))

            menu_count = conn.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0]
            if menu_count == 0:
                conn.executescript(SEED_PATH.read_text(encoding="utf-8"))
            else:
                # Upgrade image paths stored by the archived Node/Vite build
                conn.execute(
                    "UPDATE menu_items SET image_url = '/static' || image_url WHERE image_url LIKE '/images/menu/%'"
                )

            if os.environ.get("SEED_DEMO_ADMIN", "true").lower() != "false":
                admin_count = conn.execute(
                    "SELECT COUNT(*) FROM profiles WHERE role = 'admin'"
                ).fetchone()[0]
                if admin_count == 0:
                    conn.execute(
                        """
                        INSERT OR IGNORE INTO profiles
                          (id, email, password_hash, full_name, role, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                        (
                            DEMO_ADMIN_ID,
                            DEMO_ADMIN_EMAIL,
                            hash_password("admin1234"),
                            "Canteen Staff",
                            "admin",
                            datetime.now(timezone.utc).isoformat(),
                        ),
                    )
    finally:
        conn.close()

    return target
