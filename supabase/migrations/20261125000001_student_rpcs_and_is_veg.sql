-- Smart Canteen Management System — Student Schema Additions & Secure RPCs
-- Run AFTER supabase/schema.sql and BEFORE supabase/seed.sql
-- in the Supabase SQL Editor.

-- 1. Add vegetarian indicator to menu_items
alter table public.menu_items
  add column if not exists is_veg boolean not null default true;

-- 2. Remove direct client INSERT policies on orders and order_items
--    so all orders must go through the validated place_order RPC.
drop policy if exists "orders_insert_own_pending" on public.orders;
drop policy if exists "order_items_insert_own_order" on public.order_items;

-- 3. Popular menu items over the last N days (counts only, excludes cancelled orders)
create or replace function public.get_popular_items(
  p_days integer default 7,
  p_limit integer default 8
)
returns table (
  id uuid,
  name text,
  description text,
  price numeric(10, 2),
  category text,
  image_url text,
  is_veg boolean,
  is_available boolean,
  times_ordered bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_days integer := greatest(coalesce(p_days, 7), 1);
  v_limit integer := least(greatest(coalesce(p_limit, 8), 1), 24);
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Not signed in';
  end if;

  return query
  select
    m.id,
    m.name,
    m.description,
    m.price,
    m.category,
    m.image_url,
    m.is_veg,
    m.is_available,
    sum(oi.quantity)::bigint as times_ordered
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  join public.menu_items m on m.id = oi.menu_item_id
  where o.status <> 'cancelled'
    and o.created_at >= now() - make_interval(days => v_days)
    and m.is_available = true
  group by m.id, m.name, m.description, m.price, m.category, m.image_url, m.is_veg, m.is_available
  order by times_ordered desc, m.name asc
  limit v_limit;
end;
$$;

revoke all on function public.get_popular_items(integer, integer) from public, anon;
grant execute on function public.get_popular_items(integer, integer) to authenticated;

-- 4. Place order atomically using authoritative menu_items prices (qty 1..20)
create or replace function public.place_order(
  p_items jsonb,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_order_id uuid;
  v_clean_note text;
  v_total numeric(10, 2) := 0;
  v_line record;
  v_menu record;
  v_qty integer;
  v_item_id uuid;
  v_grouped record;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Not signed in';
  end if;

  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  v_clean_note := left(coalesce(btrim(p_note), ''), 200);

  -- Validate every line first (quantity 1..20 and valid menu_item_id)
  for v_line in
    select value as elem
    from jsonb_array_elements(p_items)
  loop
    if (v_line.elem ->> 'quantity') is null
       or (v_line.elem ->> 'quantity') !~ '^[0-9]+$' then
      raise exception 'Invalid quantity';
    end if;

    v_qty := (v_line.elem ->> 'quantity')::integer;
    if v_qty < 1 or v_qty > 20 then
      raise exception 'Invalid quantity';
    end if;

    begin
      v_item_id := (v_line.elem ->> 'menu_item_id')::uuid;
    exception when invalid_text_representation then
      raise exception 'An item is no longer available';
    end;

    select id, name, price, is_available
    into v_menu
    from public.menu_items
    where id = v_item_id;

    if not found or v_menu.is_available is distinct from true then
      raise exception 'An item is no longer available';
    end if;
  end loop;

  -- Enforce max 20 per item after coalescing duplicate lines and compute total
  for v_grouped in
    select
      m.id,
      m.price,
      sum((elem ->> 'quantity')::integer)::integer as total_qty
    from jsonb_array_elements(p_items) as elem
    join public.menu_items m on m.id = (elem ->> 'menu_item_id')::uuid
    group by m.id, m.price
  loop
    if v_grouped.total_qty < 1 or v_grouped.total_qty > 20 then
      raise exception 'Invalid quantity';
    end if;
    v_total := v_total + (v_grouped.price * v_grouped.total_qty);
  end loop;

  insert into public.orders (user_id, status, total, note)
  values (v_user_id, 'pending', v_total, v_clean_note)
  returning id into v_order_id;

  -- Snapshot item names and authoritative prices into order_items
  insert into public.order_items (order_id, menu_item_id, item_name, unit_price, quantity)
  select
    v_order_id,
    m.id,
    m.name,
    m.price,
    sum((elem ->> 'quantity')::integer)::integer
  from jsonb_array_elements(p_items) as elem
  join public.menu_items m on m.id = (elem ->> 'menu_item_id')::uuid
  group by m.id, m.name, m.price;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(jsonb, text) from public, anon;
grant execute on function public.place_order(jsonb, text) to authenticated;

-- 5. Cancel own pending order atomically
create or replace function public.cancel_order(
  p_order_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Not signed in';
  end if;

  update public.orders
  set status = 'cancelled'
  where id = p_order_id
    and user_id = v_user_id
    and status = 'pending';

  if not found then
    raise exception 'Order cannot be cancelled';
  end if;
end;
$$;

revoke all on function public.cancel_order(uuid) from public, anon;
grant execute on function public.cancel_order(uuid) to authenticated;
