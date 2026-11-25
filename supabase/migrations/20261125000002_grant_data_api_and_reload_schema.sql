-- Ensure Data API roles can read exposed tables and force PostgREST to reload its schema cache.
-- Run this once in the Supabase SQL Editor for project jspukvilutvpuytbbugj.

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.menu_items, public.orders, public.order_items to authenticated;

notify pgrst, 'reload schema';
