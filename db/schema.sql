-- =============================================================================
--  MIE AYAM POS — SKEMA DATABASE (PostgreSQL / Supabase)
--  Jalankan di Supabase SQL Editor, atau `npm run db:setup` untuk Postgres lokal.
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- ENUM
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('admin', 'cashier');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum ('WAITING', 'CALLED', 'PROCESSING', 'COMPLETED', 'CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum ('CASH', 'QRIS', 'TRANSFER');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('PAID', 'AWAITING_CONFIRMATION', 'REFUNDED', 'CANCELLED');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- USERS — admin & kasir
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) between 2 and 80),
  email         text not null check (position('@' in email) > 1),
  password_hash text not null,
  role          public.user_role not null default 'cashier',
  is_active     boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists users_email_lower_key on public.users (lower(email));
create index if not exists users_role_idx on public.users (role) where is_active;

-- ---------------------------------------------------------------------------
-- CATEGORIES
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 2 and 40),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists categories_name_lower_key on public.categories (lower(name));

-- ---------------------------------------------------------------------------
-- PRODUCTS — harga disimpan sebagai integer rupiah
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.categories (id) on delete restrict,
  name         text not null check (length(trim(name)) between 2 and 80),
  description  text,
  price        integer not null check (price >= 0),
  image_url    text,
  is_available boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category_id, sort_order);
create index if not exists products_available_idx on public.products (is_available);

-- ---------------------------------------------------------------------------
-- ORDERS — satu baris = satu transaksi + satu nomor antrean
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_no      text not null unique,
  queue_number  integer not null check (queue_number > 0),
  queue_date    date not null default ((now() at time zone 'Asia/Jakarta')::date),
  status        public.order_status not null default 'WAITING',
  item_count    integer not null check (item_count > 0),
  subtotal      integer not null check (subtotal >= 0),
  discount      integer not null default 0 check (discount >= 0),
  total         integer not null check (total >= 0),
  note          text,
  customer_name text,
  cashier_id    uuid references public.users (id) on delete set null,
  called_at     timestamptz,
  processing_at timestamptz,
  completed_at  timestamptz,
  cancelled_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint orders_queue_unique_per_day unique (queue_date, queue_number),
  constraint orders_total_matches_subtotal check (total = subtotal - discount)
);

create index if not exists orders_queue_date_status_idx on public.orders (queue_date, status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_cashier_idx on public.orders (cashier_id);

-- ---------------------------------------------------------------------------
-- ORDER ITEMS — snapshot nama & harga produk
-- ---------------------------------------------------------------------------
create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price   integer not null check (unit_price >= 0),
  quantity     integer not null check (quantity > 0),
  note         text,
  line_total   integer not null check (line_total >= 0),
  created_at   timestamptz not null default now(),
  constraint order_items_line_total_matches check (line_total = unit_price * quantity)
);

create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

-- ---------------------------------------------------------------------------
-- PAYMENTS — satu pembayaran per transaksi
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id) on delete restrict,
  method          public.payment_method not null,
  status          public.payment_status not null default 'PAID',
  amount          integer not null check (amount >= 0),
  cash_received   integer check (cash_received is null or cash_received >= 0),
  change_amount   integer check (change_amount is null or change_amount >= 0),
  reference       text,
  verified_by     uuid references public.users (id) on delete set null,
  note            text,
  created_at      timestamptz not null default now(),
  constraint payments_order_unique unique (order_id),
  constraint payments_cash_fields check (
    (method = 'CASH' and cash_received is not null and change_amount is not null
      and cash_received >= amount and change_amount = cash_received - amount)
    or (method <> 'CASH' and cash_received is null and change_amount is null)
  )
);

create index if not exists payments_method_idx on public.payments (method, created_at desc);

-- ---------------------------------------------------------------------------
-- QUEUE COUNTERS — atomic per tanggal operasional
-- ---------------------------------------------------------------------------
create table if not exists public.queue_counters (
  queue_date  date primary key,
  last_number integer not null default 0 check (last_number >= 0),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- STORE SETTINGS — satu baris (id = 1)
-- ---------------------------------------------------------------------------
create table if not exists public.store_settings (
  id              integer primary key default 1 check (id = 1),
  store_name      text not null default 'Mie Ayam Sedap',
  tagline         text not null default 'Mie ayam kampung, kaldu asli setiap hari',
  logo_url        text,
  hero_image_url  text default '/images/hero.webp',
  address         text,
  phone           text,
  open_hours      text default 'Setiap hari, 09.00 – 21.00',
  display_message text default 'Terima kasih telah memesan. Mohon menunggu nomor Anda dipanggil.',
  sound_enabled   boolean not null default true,
  announce_voice  boolean not null default true,
  timezone        text not null default 'Asia/Jakarta',
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- ACTIVITY LOG — jejak aktivitas penting
-- ---------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id         bigserial primary key,
  user_id    uuid references public.users (id) on delete set null,
  action     text not null,
  entity     text,
  entity_id  text,
  meta       jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_created_idx on public.activity_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- TRIGGER updated_at
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['users', 'categories', 'products', 'orders', 'store_settings']
  loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format(
      'create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()',
      t, t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- NOMOR ANTREAN — increment atomik, aman untuk multi-kasir
-- ---------------------------------------------------------------------------
create or replace function public.next_queue_number(p_date date)
returns integer
language plpgsql
as $$
declare
  v_next integer;
begin
  insert into public.queue_counters (queue_date, last_number)
  values (p_date, 1)
  on conflict (queue_date) do update
    set last_number = public.queue_counters.last_number + 1,
        updated_at = now()
  returning last_number into v_next;

  return v_next;
end $$;

-- ---------------------------------------------------------------------------
-- BUAT PESANAN — satu transaksi database: validasi, harga, antrean, item, bayar
-- p_items: [{"product_id": "...", "quantity": 2, "note": "tanpa sawi"}]
-- ---------------------------------------------------------------------------
create or replace function public.create_pos_order(
  p_cashier_id      uuid,
  p_items           jsonb,
  p_payment_method  public.payment_method,
  p_cash_received   integer default null,
  p_note            text default null,
  p_customer_name   text default null,
  p_confirm_manual  boolean default false,
  p_reference       text default null
)
returns public.orders
language plpgsql
as $$
declare
  v_order       public.orders;
  v_item        jsonb;
  v_product     public.products;
  v_qty         integer;
  v_subtotal    integer := 0;
  v_item_count  integer := 0;
  v_queue       integer;
  v_today       date := (now() at time zone 'Asia/Jakarta')::date;
  v_change      integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CART_EMPTY' using errcode = 'P0001';
  end if;

  if jsonb_array_length(p_items) > 40 then
    raise exception 'CART_TOO_LARGE' using errcode = 'P0001';
  end if;

  -- Validasi & hitung harga dari database (bukan dari client)
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'INVALID_QUANTITY' using errcode = 'P0001';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid
    for share;

    if not found then
      raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0001';
    end if;
    if not v_product.is_available then
      raise exception 'PRODUCT_UNAVAILABLE:%', v_product.name using errcode = 'P0001';
    end if;

    v_subtotal := v_subtotal + (v_product.price * v_qty);
    v_item_count := v_item_count + v_qty;
  end loop;

  if p_payment_method = 'CASH' then
    if p_cash_received is null or p_cash_received < v_subtotal then
      raise exception 'INSUFFICIENT_CASH' using errcode = 'P0001';
    end if;
    v_change := p_cash_received - v_subtotal;
  else
    if not coalesce(p_confirm_manual, false) then
      raise exception 'PAYMENT_NOT_CONFIRMED' using errcode = 'P0001';
    end if;
    v_change := null;
  end if;

  v_queue := public.next_queue_number(v_today);

  insert into public.orders (
    order_no, queue_number, queue_date, status, item_count,
    subtotal, discount, total, note, customer_name, cashier_id
  ) values (
    'TRX-' || to_char(v_today, 'YYYYMMDD') || '-' || lpad(v_queue::text, 3, '0'),
    v_queue, v_today, 'WAITING', v_item_count,
    v_subtotal, 0, v_subtotal,
    nullif(trim(coalesce(p_note, '')), ''),
    nullif(trim(coalesce(p_customer_name, '')), ''),
    p_cashier_id
  ) returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;

    select * into v_product from public.products where id = (v_item->>'product_id')::uuid;

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity, note, line_total)
    values (
      v_order.id,
      v_product.id,
      v_product.name,
      v_product.price,
      v_qty,
      nullif(trim(coalesce(v_item->>'note', '')), ''),
      v_product.price * v_qty
    );
  end loop;

  insert into public.payments (
    order_id, method, status, amount, cash_received, change_amount, reference, verified_by, note
  ) values (
    v_order.id,
    p_payment_method,
    'PAID',
    v_subtotal,
    case when p_payment_method = 'CASH' then p_cash_received else null end,
    v_change,
    nullif(trim(coalesce(p_reference, '')), ''),
    p_cashier_id,
    case when p_payment_method = 'CASH' then 'Tunai' else 'Dikonfirmasi manual oleh kasir' end
  );

  perform pg_notify('pos_events', json_build_object(
    'type', 'order.created',
    'order_id', v_order.id,
    'queue_number', v_order.queue_number
  )::text);

  return v_order;
end $$;

-- ---------------------------------------------------------------------------
-- UBAH STATUS — transisi divalidasi di database
-- ---------------------------------------------------------------------------
create or replace function public.set_order_status(
  p_order_id uuid,
  p_status   public.order_status,
  p_user_id  uuid
)
returns public.orders
language plpgsql
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_order.status = p_status then
    return v_order;
  end if;

  if not (
       (v_order.status = 'WAITING'    and p_status in ('CALLED', 'PROCESSING', 'CANCELLED'))
    or (v_order.status = 'CALLED'     and p_status in ('PROCESSING', 'CANCELLED'))
    or (v_order.status = 'PROCESSING' and p_status in ('COMPLETED', 'CANCELLED'))
  ) then
    raise exception 'INVALID_STATUS_TRANSITION:%->%', v_order.status, p_status using errcode = 'P0001';
  end if;

  update public.orders
  set status        = p_status,
      called_at     = case when p_status = 'CALLED' then now() else called_at end,
      processing_at = case when p_status = 'PROCESSING' then now() else processing_at end,
      completed_at  = case when p_status = 'COMPLETED' then now() else completed_at end,
      cancelled_at  = case when p_status = 'CANCELLED' then now() else cancelled_at end
  where id = p_order_id
  returning * into v_order;

  if p_status = 'CANCELLED' then
    update public.payments
      set status = 'REFUNDED',
          note = coalesce(note, 'Dibatalkan, dana dikembalikan')
      where order_id = p_order_id and status = 'PAID';
  end if;

  insert into public.activity_logs (user_id, action, entity, entity_id, meta)
  values (p_user_id, 'order.status_changed', 'order', p_order_id::text,
          jsonb_build_object('from', v_order.status, 'to', p_status));

  perform pg_notify('pos_events', json_build_object(
    'type', 'order.updated',
    'order_id', v_order.id,
    'status', p_status,
    'queue_number', v_order.queue_number
  )::text);

  return v_order;
end $$;

-- ---------------------------------------------------------------------------
-- RESET / SET NOMOR ANTREAN
-- p_mode: 'reset' (hanya jika belum ada transaksi hari ini) | 'set_next'
-- ---------------------------------------------------------------------------
create or replace function public.reset_queue_counter(
  p_date date,
  p_next integer default 1,
  p_mode text default 'set_next',
  p_user_id uuid default null
)
returns integer
language plpgsql
as $$
declare
  v_max integer;
  v_value integer;
begin
  select coalesce(max(queue_number), 0) into v_max
  from public.orders where queue_date = p_date;

  if p_mode = 'reset' then
    if v_max > 0 then
      raise exception 'QUEUE_NOT_EMPTY' using errcode = 'P0001';
    end if;
    v_value := 0;
  else
    if p_next < 1 or p_next > 9999 then
      raise exception 'INVALID_QUEUE_START' using errcode = 'P0001';
    end if;
    if p_next <= v_max then
      raise exception 'QUEUE_START_TOO_LOW:%', v_max using errcode = 'P0001';
    end if;
    v_value := p_next - 1;
  end if;

  insert into public.queue_counters (queue_date, last_number)
  values (p_date, v_value)
  on conflict (queue_date) do update
    set last_number = excluded.last_number, updated_at = now();

  insert into public.activity_logs (user_id, action, entity, entity_id, meta)
  values (p_user_id, 'queue.counter_updated', 'queue_counter', p_date::text,
          jsonb_build_object('mode', p_mode, 'last_number', v_value));

  perform pg_notify('pos_events', json_build_object(
    'type', 'queue.counter_updated',
    'date', p_date
  )::text);

  return v_value;
end $$;

-- ---------------------------------------------------------------------------
-- DEFAULT SETTINGS
-- ---------------------------------------------------------------------------
insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- QUEUE BOARD — sinyal realtime publik tanpa data pribadi
-- Disinkronkan otomatis dari orders; dibaca anon untuk Supabase Realtime.
-- ---------------------------------------------------------------------------
create table if not exists public.queue_board (
  order_id      uuid primary key references public.orders(id) on delete cascade,
  queue_date    date not null,
  queue_number  integer not null,
  status        public.order_status not null,
  called_at     timestamptz,
  updated_at    timestamptz not null default now()
);

create index if not exists queue_board_date_idx on public.queue_board (queue_date, status);

create or replace function public.sync_queue_board()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.queue_board (order_id, queue_date, queue_number, status, called_at, updated_at)
  values (new.id, new.queue_date, new.queue_number, new.status, new.called_at, now())
  on conflict (order_id) do update
    set status = excluded.status,
        called_at = excluded.called_at,
        updated_at = now();

  perform pg_notify('pos_events', json_build_object(
    'type', 'queue.board_updated',
    'order_id', new.id,
    'queue_number', new.queue_number
  )::text);
  return new;
end $$;

drop trigger if exists orders_sync_queue_board on public.orders;
create trigger orders_sync_queue_board
after insert or update of status, called_at on public.orders
for each row execute function public.sync_queue_board();

insert into public.queue_board (order_id, queue_date, queue_number, status, called_at, updated_at)
select id, queue_date, queue_number, status, called_at, now() from public.orders
on conflict (order_id) do nothing;
