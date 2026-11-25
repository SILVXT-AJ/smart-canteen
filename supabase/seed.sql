-- Seed sample canteen menu items for initial connection & RLS verification
insert into public.menu_items (name, description, price, category, image_url, is_available)
values
  ('Masala Dosa', 'Crispy fermented crepe filled with spiced potato masala, served with sambar and coconut chutney.', 45.00, 'Breakfast', null, true),
  ('Veg Fried Rice', 'Wok-tossed basmati rice with seasonal vegetables and mild soy seasoning.', 65.00, 'Lunch', null, true),
  ('Paneer Roll', 'Warm paratha wrap stuffed with grilled paneer cubes, mint chutney, and pickled onions.', 55.00, 'Snacks', null, true),
  ('Filter Coffee', 'Traditional South Indian decoction coffee frothed with hot milk.', 20.00, 'Beverages', null, true),
  ('Lemon Mint Cooler', 'Chilled fresh lime juice muddled with garden mint leaves.', 25.00, 'Beverages', null, true);
