-- Smart Canteen sample menu items for SQLite
INSERT OR IGNORE INTO menu_items (id, name, description, price, category, image_url, is_veg, is_available)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Masala Dosa', 'Crispy fermented crepe filled with spiced potato masala, served with sambar and coconut chutney.', 45.00, 'Breakfast', '/images/menu/masala-dosa.png', 1, 1),
  ('11111111-1111-4111-8111-111111111102', 'Veg Fried Rice', 'Wok-tossed basmati rice with seasonal vegetables and mild soy seasoning.', 65.00, 'Lunch', '/images/menu/veg-fried-rice.png', 1, 1),
  ('11111111-1111-4111-8111-111111111103', 'Paneer Roll', 'Warm paratha wrap stuffed with grilled paneer cubes, mint chutney, and pickled onions.', 55.00, 'Snacks', '/images/menu/paneer-roll.png', 1, 1),
  ('11111111-1111-4111-8111-111111111104', 'Filter Coffee', 'Traditional South Indian decoction coffee frothed with hot milk.', 20.00, 'Beverages', '/images/menu/filter-coffee.png', 1, 1),
  ('11111111-1111-4111-8111-111111111105', 'Lemon Mint Cooler', 'Chilled fresh lime juice muddled with garden mint leaves.', 25.00, 'Beverages', '/images/menu/lemon-mint-cooler.png', 1, 1);
