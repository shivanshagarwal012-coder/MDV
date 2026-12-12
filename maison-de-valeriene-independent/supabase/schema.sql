-- Maison De Valeriene independent store schema.
-- Run this in Supabase SQL Editor. Do not expose the service-role key to the browser.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  short_title text,
  subtitle text,
  description text not null default '',
  collection_name text not null default 'Fate & Glory',
  hero_image text not null,
  gallery_images text[] not null default '{}',
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  sku text unique,
  price_paise bigint,
  inventory_quantity integer not null default 0 check (inventory_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(product_id, size),
  check (price_paise is null or price_paise > 0)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending','paid','payment_failed','cancelled','needs_attention')),
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  subtotal_paise bigint not null check (subtotal_paise >= 0),
  shipping_paise bigint not null check (shipping_paise >= 0),
  total_paise bigint not null check (total_paise > 0),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_variant_id uuid not null references public.product_variants(id),
  product_title text not null,
  size text not null,
  quantity integer not null check (quantity > 0),
  unit_price_paise bigint not null check (unit_price_paise > 0)
);

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Public can view published products" on public.products;
create policy "Public can view published products" on public.products for select using (is_published = true);
drop policy if exists "Public can view active variants of published products" on public.product_variants;
create policy "Public can view active variants of published products" on public.product_variants for select using (is_active = true and exists (select 1 from public.products p where p.id = product_id and p.is_published = true));

-- No public order read/write policies: server routes use the service-role key.

create or replace function public.mdv_finalize_paid_order(p_razorpay_order_id text, p_payment_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order from public.orders where razorpay_order_id = p_razorpay_order_id for update;
  if not found then return false; end if;
  if v_order.status = 'paid' then return true; end if;
  if v_order.status not in ('pending','payment_failed','needs_attention') then return false; end if;

  -- Lock every size row first and validate the complete order before decrementing
  -- any inventory. This prevents partial stock deductions on multi-line orders.
  for v_item in
    select pv.id, pv.inventory_quantity, oi.quantity
    from public.order_items oi
    join public.product_variants pv on pv.id = oi.product_variant_id
    where oi.order_id = v_order.id
    order by pv.id
    for update of pv
  loop
    if v_item.inventory_quantity < v_item.quantity then
      update public.orders set status = 'needs_attention', razorpay_payment_id = p_payment_id where id = v_order.id;
      return false;
    end if;
  end loop;

  update public.product_variants pv
    set inventory_quantity = pv.inventory_quantity - oi.quantity
    from public.order_items oi
    where oi.order_id = v_order.id and pv.id = oi.product_variant_id;

  update public.orders set status = 'paid', razorpay_payment_id = p_payment_id, paid_at = now() where id = v_order.id;
  return true;
end;
$$;

-- Only backend service-role calls should execute this function.
revoke all on function public.mdv_finalize_paid_order(text, text) from public, anon, authenticated;
grant execute on function public.mdv_finalize_paid_order(text, text) to service_role;

-- Catalogue seed: products remain unpublished and have no variants until prices, sizes and inventory are confirmed.
insert into public.products (slug,title,short_title,subtitle,description,collection_name,hero_image,gallery_images,is_published,is_featured)
values
('fortune-favours-the-bold','Fortune Favours the Bold','Fortune Favours','A study in ambition','Fortune favours those who dare. Inspired by classical sculpture and the timeless pursuit of ambition, this oversized black hoodie pairs a sculptural marble bust with red editorial typography and graphic striping. The front stays understated with a small MDV chest insignia.','Fate & Glory','/images/fortune-favours-back.png',array['/images/fortune-favours-front.png','/images/fortune-favours-back.png'],false,true),
('la-victoire','La Victoire','La Victoire','A study in victory','A symbol of triumph. An expression of ambition. La Victoire draws inspiration from the Winged Victory of Samothrace, pairing monochromatic sculpture with architectural striping and red French typography on an oversized black silhouette.','Fate & Glory','/images/la-victoire-back.png',array['/images/la-victoire-back.png'],false,true)
on conflict (slug) do nothing;

-- Admin profiles. Create an Auth user in Supabase first, then insert its auth.users id here.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles for select using (auth.uid() = id);

-- Protect the admin-only data routes with an Auth profile check in the server.
-- Do not grant table write access to anon/authenticated roles from this schema.
