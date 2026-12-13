-- =============================================================================
--  RLS & KEBIJAKAN AKSES (khusus Supabase)
--  Server aplikasi terhubung lewat koneksi Postgres langsung sehingga RLS
--  tidak berlaku untuknya; kebijakan di bawah melindungi akses lewat API
--  publik Supabase (anon / authenticated key) bila suatu saat dipakai.
-- =============================================================================

alter table public.users          enable row level security;
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.payments       enable row level security;
alter table public.queue_counters enable row level security;
alter table public.store_settings enable row level security;
alter table public.activity_logs  enable row level security;

create or replace function public.jwt_app_role()
returns text language sql stable as $$
  select coalesce(
    nullif(auth.jwt() -> 'app_metadata' ->> 'role', ''),
    nullif(auth.jwt() ->> 'role', ''),
    'anon'
  );
$$;

-- USERS: admin melihat semua, pengguna melihat dirinya sendiri
drop policy if exists users_admin_all on public.users;
create policy users_admin_all on public.users
  for all to authenticated
  using (public.jwt_app_role() = 'admin')
  with check (public.jwt_app_role() = 'admin');

drop policy if exists users_self_read on public.users;
create policy users_self_read on public.users
  for select to authenticated
  using (id = auth.uid());

-- KATEGORI & PRODUK: semua staf boleh membaca, admin boleh mengubah
drop policy if exists categories_staff_read on public.categories;
create policy categories_staff_read on public.categories
  for select to authenticated using (true);

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories
  for all to authenticated
  using (public.jwt_app_role() = 'admin')
  with check (public.jwt_app_role() = 'admin');

drop policy if exists products_staff_read on public.products;
create policy products_staff_read on public.products
  for select to authenticated using (true);

drop policy if exists products_admin_write on public.products;
create policy products_admin_write on public.products
  for all to authenticated
  using (public.jwt_app_role() = 'admin')
  with check (public.jwt_app_role() = 'admin');

-- TRANSAKSI: staf boleh membaca. Penulisan WAJIB lewat fungsi server
-- (create_pos_order / set_order_status) memakai koneksi server, bukan API anon.
drop policy if exists orders_staff_read on public.orders;
create policy orders_staff_read on public.orders
  for select to authenticated
  using (public.jwt_app_role() in ('admin', 'cashier'));

drop policy if exists order_items_staff_read on public.order_items;
create policy order_items_staff_read on public.order_items
  for select to authenticated
  using (public.jwt_app_role() in ('admin', 'cashier'));

drop policy if exists payments_staff_read on public.payments;
create policy payments_staff_read on public.payments
  for select to authenticated
  using (public.jwt_app_role() in ('admin', 'cashier'));

-- ANTREAN: staf boleh membaca, hanya admin yang boleh mengubah counter
drop policy if exists queue_counters_staff_read on public.queue_counters;
create policy queue_counters_staff_read on public.queue_counters
  for select to authenticated using (public.jwt_app_role() in ('admin', 'cashier'));

drop policy if exists queue_counters_admin_write on public.queue_counters;
create policy queue_counters_admin_write on public.queue_counters
  for all to authenticated
  using (public.jwt_app_role() = 'admin')
  with check (public.jwt_app_role() = 'admin');

-- PENGATURAN: staf boleh membaca, admin boleh mengubah
drop policy if exists settings_staff_read on public.store_settings;
create policy settings_staff_read on public.store_settings
  for select to authenticated using (true);

drop policy if exists settings_admin_write on public.store_settings;
create policy settings_admin_write on public.store_settings
  for all to authenticated
  using (public.jwt_app_role() = 'admin')
  with check (public.jwt_app_role() = 'admin');

-- LOG: hanya admin
drop policy if exists activity_logs_admin_read on public.activity_logs;
create policy activity_logs_admin_read on public.activity_logs
  for select to authenticated using (public.jwt_app_role() = 'admin');

-- =============================================================================
-- CATATAN
-- 1. Display antrean tidak memakai kunci anon untuk membaca tabel; data
--    dikirim oleh server melalui endpoint ringkas (hanya nomor & status).
-- 2. Service role key hanya dipakai di server (environment variable tanpa
--    prefix NEXT_PUBLIC_) dan tidak pernah dikirim ke browser.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- QUEUE BOARD: sinyal realtime publik (tanpa nama pelanggan / nominal)
-- ---------------------------------------------------------------------------
alter table public.queue_board enable row level security;
grant select on public.queue_board to anon, authenticated;

drop policy if exists queue_board_public_read on public.queue_board;
create policy queue_board_public_read on public.queue_board
  for select to anon, authenticated using (true);

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'queue_board'
    ) then
      execute 'alter publication supabase_realtime add table public.queue_board';
    end if;
  end if;
end $$;
