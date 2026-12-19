import os
import tempfile
import unittest
from pathlib import Path

from app import create_app
from db import DEMO_ADMIN_EMAIL, get_connection, init_db
from promote_admin import promote_admin


class SmartCanteenTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmpdir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmpdir.name) / "test_canteen.db"
        self.app = create_app(db_path=self.db_path, session_secret="test-secret-key")
        self.client = self.app.test_client()

    def tearDown(self) -> None:
        self.tmpdir.cleanup()

    def _signup(self, email: str, password: str = "pass1234", full_name: str = "Student User", client=None):
        c = client or self.client
        return c.post(
            "/api/auth/signup",
            json={"email": email, "password": password, "fullName": full_name, "role": "admin"},
        )

    def test_health_and_root_html(self) -> None:
        res_root = self.client.get("/")
        self.assertEqual(res_root.status_code, 200)
        self.assertIn(b"Smart Canteen", res_root.data)

        res_health = self.client.get("/api/health")
        self.assertEqual(res_health.status_code, 200)
        self.assertEqual(res_health.get_json(), {"ok": True})

    def test_init_db_seeds_menu_and_demo_admin(self) -> None:
        custom_db = Path(self.tmpdir.name) / "seed_check.db"
        init_db(custom_db)
        conn = get_connection(custom_db)
        try:
            menu_count = conn.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0]
            self.assertGreaterEqual(menu_count, 5)
            admin = conn.execute(
                "SELECT email, role FROM profiles WHERE email = ?", (DEMO_ADMIN_EMAIL,)
            ).fetchone()
            self.assertIsNotNone(admin)
            self.assertEqual(admin["role"], "admin")

            with conn:
                conn.execute("UPDATE menu_items SET image_url = '/images/menu/masala-dosa.jpg'")
        finally:
            conn.close()

        init_db(custom_db)
        conn2 = get_connection(custom_db)
        try:
            img = conn2.execute("SELECT image_url FROM menu_items LIMIT 1").fetchone()[0]
            self.assertEqual(img, "/static/images/menu/masala-dosa.jpg")
        finally:
            conn2.close()

    def test_signup_forces_student_role_and_auth_cycle(self) -> None:
        # Unauthenticated menu read is rejected
        self.assertEqual(self.client.get("/api/menu").status_code, 401)
        self.assertEqual(self.client.get("/api/auth/me").get_json(), {"user": None})

        # Even if client sends role='admin', server must force student
        res = self._signup("aarav@college.edu")
        self.assertEqual(res.status_code, 201)
        user = res.get_json()["user"]
        self.assertEqual(user["role"], "student")
        self.assertEqual(user["email"], "aarav@college.edu")

        # Session persisted via HttpOnly cookie
        me = self.client.get("/api/auth/me").get_json()["user"]
        self.assertEqual(me["id"], user["id"])

        # Logout clears session
        self.assertEqual(self.client.post("/api/auth/logout").status_code, 200)
        self.assertIsNone(self.client.get("/api/auth/me").get_json()["user"])

        # Wrong password fails, valid login succeeds
        bad = self.client.post("/api/auth/login", json={"email": "aarav@college.edu", "password": "wrong"})
        self.assertEqual(bad.status_code, 401)
        good = self.client.post("/api/auth/login", json={"email": "aarav@college.edu", "password": "pass1234"})
        self.assertEqual(good.status_code, 200)
        self.assertEqual(good.get_json()["user"]["role"], "student")

    def test_guest_login_creates_student_session(self) -> None:
        res = self.client.post("/api/auth/guest")
        self.assertEqual(res.status_code, 201)
        user = res.get_json()["user"]
        self.assertEqual(user["role"], "student")
        self.assertEqual(self.client.get("/api/menu").status_code, 200)

    def test_order_server_pricing_limits_and_cancel(self) -> None:
        self._signup("student1@college.edu")
        menu = self.client.get("/api/menu").get_json()
        first = menu[0]
        second = menu[1]

        # Reject invalid quantities (0 or > 20 combined)
        bad_qty = self.client.post(
            "/api/orders",
            json={"items": [{"menu_item_id": first["id"], "quantity": 21}], "note": None},
        )
        self.assertEqual(bad_qty.status_code, 400)

        # Client price is ignored; note is clamped to 200 chars
        long_note = "x" * 250
        placed = self.client.post(
            "/api/orders",
            json={
                "items": [
                    {"menu_item_id": first["id"], "quantity": 2, "price": 0.01},
                    {"menu_item_id": second["id"], "quantity": 1, "unit_price": 0},
                ],
                "note": long_note,
            },
        )
        self.assertEqual(placed.status_code, 201)
        order_id = placed.get_json()["id"]

        orders = self.client.get("/api/orders").get_json()
        self.assertEqual(len(orders), 1)
        order = orders[0]
        self.assertEqual(order["id"], order_id)
        self.assertEqual(order["status"], "pending")
        expected_total = round(first["price"] * 2 + second["price"], 2)
        self.assertAlmostEqual(order["total"], expected_total, places=2)
        self.assertEqual(len(order["note"]), 200)

        # Popular items includes ordered item and clamps params cleanly
        popular = self.client.get("/api/menu/popular?days=9999&limit=50").get_json()
        self.assertTrue(any(item["id"] == first["id"] for item in popular))

        # Another student cannot cancel someone else's order
        other = self.app.test_client()
        self._signup("student2@college.edu", client=other)
        other_cancel = other.post(f"/api/orders/{order_id}/cancel")
        self.assertEqual(other_cancel.status_code, 400)
        self.assertEqual(other_cancel.get_json()["error"], "Order cannot be cancelled")

        # Owner can cancel while pending, but not twice
        ok_cancel = self.client.post(f"/api/orders/{order_id}/cancel")
        self.assertEqual(ok_cancel.status_code, 200)
        self.assertEqual(ok_cancel.get_json(), {"ok": True})
        second_cancel = self.client.post(f"/api/orders/{order_id}/cancel")
        self.assertEqual(second_cancel.status_code, 400)

    def test_admin_guards_status_transitions_and_menu_crud(self) -> None:
        # Student cannot access admin routes
        self._signup("regular@college.edu")
        self.assertEqual(self.client.get("/api/admin/orders").status_code, 403)
        self.assertEqual(
            self.client.post(
                "/api/admin/menu",
                json={"name": "Hack Dish", "price": 10, "category": "Snacks"},
            ).status_code,
            403,
        )

        # Place an order as student first
        menu = self.client.get("/api/menu").get_json()
        order_res = self.client.post(
            "/api/orders",
            json={"items": [{"menu_item_id": menu[0]["id"], "quantity": 1}], "note": "No chili"},
        )
        order_id = order_res.get_json()["id"]

        # Promote and log in as admin in a fresh client
        promoted = promote_admin("regular@college.edu", db_path=self.db_path)
        self.assertEqual(promoted["role"], "admin")

        admin_client = self.app.test_client()
        login_res = admin_client.post(
            "/api/auth/login", json={"email": DEMO_ADMIN_EMAIL, "password": "admin1234"}
        )
        self.assertEqual(login_res.status_code, 200)

        # Create dish, mark unavailable, reject student checkout for sold-out dish, then delete
        created = admin_client.post(
            "/api/admin/menu",
            json={
                "name": "Samosa Plate",
                "price": 30,
                "category": "Snacks",
                "description": "Crispy potato samosas",
                "is_veg": True,
                "is_available": False,
            },
        )
        self.assertEqual(created.status_code, 201)
        new_dish_id = created.get_json()["id"]

        sold_out_order = self.client.post(
            "/api/orders",
            json={"items": [{"menu_item_id": new_dish_id, "quantity": 1}]},
        )
        self.assertEqual(sold_out_order.status_code, 400)

        toggled = admin_client.patch(f"/api/admin/menu/{new_dish_id}", json={"is_available": True})
        self.assertEqual(toggled.status_code, 200)
        self.assertEqual(admin_client.delete(f"/api/admin/menu/{new_dish_id}").status_code, 200)

        # Valid transitions: pending -> preparing -> ready -> completed; invalid jump fails
        bad_jump = admin_client.patch(f"/api/admin/orders/{order_id}/status", json={"status": "completed"})
        self.assertEqual(bad_jump.status_code, 400)

        for next_status in ("preparing", "ready", "completed"):
            step = admin_client.patch(f"/api/admin/orders/{order_id}/status", json={"status": next_status})
            self.assertEqual(step.status_code, 200)
            self.assertEqual(step.get_json()["status"], next_status)

    def test_kitchen_summary_csv_demo_seed_and_counter_board(self) -> None:
        # Student cannot access admin summary, CSV export, or demo seeder
        self._signup("viewer@college.edu")
        self.assertEqual(self.client.get("/api/admin/summary").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/orders.csv").status_code, 403)
        self.assertEqual(self.client.post("/api/admin/demo-orders").status_code, 403)

        # Student places an order with leading '=' in note to verify CSV sanitization
        menu = self.client.get("/api/menu").get_json()
        self.client.post(
            "/api/orders",
            json={"items": [{"menu_item_id": menu[0]["id"], "quantity": 2}], "note": "=CMD()"},
        )

        admin_client = self.app.test_client()
        self.assertEqual(
            admin_client.post(
                "/api/auth/login", json={"email": DEMO_ADMIN_EMAIL, "password": "admin1234"}
            ).status_code,
            200,
        )

        seeded = admin_client.post("/api/admin/demo-orders")
        self.assertEqual(seeded.status_code, 201)
        self.assertEqual(seeded.get_json()["created"], 3)

        summary = admin_client.get("/api/admin/summary")
        self.assertEqual(summary.status_code, 200)
        data = summary.get_json()
        self.assertGreaterEqual(data["active_count"], 4)
        self.assertGreater(data["revenue_today"], 0)
        self.assertTrue(len(data["prep_batches"]) >= 1)
        self.assertIsNotNone(data["top_dish"])

        csv_res = admin_client.get("/api/admin/orders.csv")
        self.assertEqual(csv_res.status_code, 200)
        self.assertIn("text/csv", csv_res.content_type)
        csv_text = csv_res.data.decode("utf-8")
        self.assertIn("order_number,status,total", csv_text)
        self.assertIn("'=CMD()", csv_text)

        # Counter route & non-PII live board work without exposing customer emails
        self.assertEqual(self.app.test_client().get("/counter").status_code, 200)
        counter = self.app.test_client().get("/api/counter")
        self.assertEqual(counter.status_code, 200)
        tickets = counter.get_json()
        self.assertTrue(all(t["status"] in ("preparing", "ready") for t in tickets))
        self.assertTrue(any(t["status"] == "ready" for t in tickets))
        for ticket in tickets:
            self.assertNotIn("customer_email", ticket)
            self.assertNotIn("email", ticket)


if __name__ == "__main__":
    unittest.main()
