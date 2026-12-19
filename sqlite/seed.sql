-- Smart Canteen sample menu items for SQLite
INSERT OR IGNORE INTO menu_items (id, name, description, price, category, image_url, is_veg, is_available)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Masala Dosa', 'Crispy fermented crepe filled with spiced potato masala, served with sambar and coconut chutney.', 45.00, 'Breakfast', '/static/images/menu/masala-dosa.jpg', 1, 1),
  ('11111111-1111-4111-8111-111111111102', 'Veg Fried Rice', 'Wok-tossed basmati rice with seasonal vegetables and mild soy seasoning.', 65.00, 'Lunch', '/static/images/menu/veg-fried-rice.jpg', 1, 1),
  ('11111111-1111-4111-8111-111111111103', 'Paneer Roll', 'Warm paratha wrap stuffed with grilled paneer cubes, mint chutney, and pickled onions.', 55.00, 'Snacks', '/static/images/menu/paneer-roll.jpg', 1, 1),
  ('11111111-1111-4111-8111-111111111104', 'Filter Coffee', 'Traditional South Indian decoction coffee frothed with hot milk.', 20.00, 'Beverages', '/static/images/menu/filter-coffee.jpg', 1, 1),
  ('11111111-1111-4111-8111-111111111105', 'Lemon Mint Cooler', 'Chilled fresh lime juice muddled with garden mint leaves.', 25.00, 'Beverages', '/static/images/menu/lemon-mint-cooler.jpg', 1, 1);
