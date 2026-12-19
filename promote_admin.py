import argparse
import sys
from pathlib import Path

from db import DEFAULT_DB_PATH, get_connection, init_db


def promote_admin(email: str, db_path: Path | str = DEFAULT_DB_PATH) -> dict:
    """Promote an existing profile (matched by email) to role='admin'."""
    cleaned = str(email or "").strip().lower()
    if not cleaned or "@" not in cleaned:
        raise ValueError("Provide a valid email address.")

    conn = get_connection(db_path)
    try:
        with conn:
            row = conn.execute(
                "SELECT id, email, full_name, role FROM profiles WHERE email = ?",
                (cleaned,),
            ).fetchone()
            if not row:
                raise LookupError(f"User not found: {cleaned}")

            if row["role"] != "admin":
                conn.execute(
                    "UPDATE profiles SET role = 'admin' WHERE id = ?",
                    (row["id"],),
                )

            return {
                "id": row["id"],
                "email": row["email"],
                "full_name": row["full_name"],
                "role": "admin",
            }
    finally:
        conn.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Promote a Smart Canteen user to admin.")
    parser.add_argument("email", help="Email address of an existing registered account")
    parser.add_argument("--db", default=str(DEFAULT_DB_PATH), help="Optional path to SQLite DB")
    args = parser.parse_args()

    init_db(args.db)
    try:
        promoted = promote_admin(args.email, args.db)
        print(f"Promoted {promoted['email']} ({promoted['id']}) to role='admin'.")
        return 0
    except (ValueError, LookupError) as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
