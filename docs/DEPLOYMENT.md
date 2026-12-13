# Deployment — Supabase + Vercel

Panduan ini memasang aplikasi ke produksi dengan dua subdomain:

- `kasir.domain.com` → meja kasir & admin
- `antrian.domain.com` → layar pelanggan (read-only)

Keduanya menunjuk ke **satu deployment**; middleware mengenali host dan mengarahkan
root ke `/kasir` atau `/display`.

## 1. Siapkan Supabase

1. Buat project baru di Supabase, pilih region terdekat (mis. Singapore).
2. Buka **SQL Editor**, jalankan isi `db/schema.sql`.
3. Jalankan `db/policies.sql` (RLS, grant `queue_board`, publikasi Realtime).
4. Periksa **Table Editor**: `users`, `categories`, `products`, `orders`, `order_items`,
   `payments`, `queue_counters`, `store_settings`, `activity_logs`, `queue_board`.
5. (Opsional, untuk upload foto) **Storage → New bucket** bernama `menu`, centang
   *Public bucket*. Service role key tetap server-only.
6. Salin connection string dari **Project Settings → Database**. Untuk Vercel gunakan
   connection pooling (port `6543`) dan tambahkan `?sslmode=require` bila perlu.

### Mengisi data awal

Dari mesin lokal, arahkan `DATABASE_URL` ke Supabase lalu jalankan:

```bash
npm run db:seed
```

Seed membuat kategori, 11 menu, dan dua akun demo. Segera ganti kata sandinya:

```bash
npm run user:password admin@mieayam.id 'SandiAdminBaru!'
npm run user:password kasir@mieayam.id 'SandiKasirBaru!'
```

Hapus juga kartu akun demo di `src/app/login/login-form.tsx` sebelum go-live.

## 2. Deploy ke Vercel

1. Import repository ke Vercel (framework terdeteksi: Next.js).
2. Tambahkan environment variables:

| Key | Nilai |
| --- | --- |
| `DATABASE_URL` | Connection string Supabase (pooler) |
| `AUTH_SECRET` | `openssl rand -hex 32` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
| `SUPABASE_URL` | `https://xxxx.supabase.co` (upload) |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key (server-only) |
| `STORE_TIMEZONE` | `Asia/Jakarta` |

3. Deploy. Build command `npm run build`, output default Next.js.
4. Tambahkan domain `kasir.domain.com` dan `antrian.domain.com` di **Settings → Domains**,
   lalu buat CNAME sesuai instruksi Vercel.

Perilaku host:

| Host | Root `/` | Catatan |
| --- | --- | --- |
| `kasir.domain.com` | redirect `/kasir` | Jika belum login → `/login` |
| `antrian.domain.com` | rewrite `/display` | `/kasir` dan `/admin` diblokir |
| domain lain | halaman login | Bisa dipakai untuk pratinjau |

## 3. Supabase Realtime

Supabase Realtime dipakai sebagai sinyal perubahan, bukan sumber data langsung.
Aplikasi tetap mengambil snapshot lewat `/api/display/queue`.

1. Pastikan `queue_board` ada di **Database → Replication** (`supabase_realtime`).
   `db/policies.sql` menambahkan tabel ini secara otomatis.
2. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`, lalu redeploy.
3. Tabel `queue_board` hanya berisi tanggal, nomor, status, dan waktu panggil — tanpa
   nama pelanggan, catatan, atau nominal. Policy `select` untuk `anon` aman.

Bila env Supabase kosong, aplikasi memakai SSE (`/api/events`) dari Postgres
`LISTEN/NOTIFY`. SSE cocok untuk satu server Node yang persisten (VPS, Railway, Fly.io).
Pada Vercel, aktifkan Supabase Realtime agar layar tetap menerima perubahan saat
function SSE diputus.

## 4. Checklist keamanan setelah deploy

- [ ] Ganti kata sandi `admin@mieayam.id` dan `kasir@mieayam.id`.
- [ ] Hapus kartu akun demo dari halaman login.
- [ ] `AUTH_SECRET` acak, minimal 32 byte; jangan pernah commit `.env.local`.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` hanya di server; jangan beri prefix `NEXT_PUBLIC_`.
- [ ] Rotasi password database dan service role bila pernah terekspos.
- [ ] Pastikan HTTPS aktif (Vercel otomatis).
- [ ] Batasi akses SQL Editor/pooler ke tim tepercaya.
- [ ] Aktifkan backup harian Supabase (Plan berbayar) atau `pg_dump` terjadwal.
- [ ] Tinjau `activity_logs` untuk pembatalan dan perubahan counter.
- [ ] Uji satu transaksi nyata dan satu panggilan antrean setelah deploy.

## 5. Operasional harian

- Nomor antrean otomatis mengikuti tanggal `STORE_TIMEZONE`; tidak perlu cron reset.
- Nomor yang dibatalkan tetap tercatat dan tidak dipakai ulang.
- Menu habis cukup dinonaktifkan (bukan dihapus) agar riwayat tetap utuh.
- Foto menu dapat diunggah dari admin; tanpa Supabase Storage file disimpan di
  `public/uploads` dan disajikan lewat `/uploads/[file]`.
- Layar display sebaiknya dibuka fullscreen (tombol di kanan bawah), lalu tekan
  **Aktifkan suara** sekali setelah browser dibuka.

## 6. Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Login berhasil lalu terlempar lagi | `AUTH_SECRET` berubah / cookie lama | Hapus cookie `pos_session`, login ulang |
| Display tidak update | SSE terputus di serverless | Isi env Supabase Realtime, redeploy |
| Foto upload 404 | File ditulis setelah build | Pastikan route `/uploads/[file]` terdeploy; di Supabase cek bucket publik |
| `password authentication failed` | Connection string/password salah | Ambil ulang dari Supabase, URL-encode karakter khusus |
| `self signed certificate` | SSL pooler | Tambahkan `?sslmode=require`; aplikasi memakai `rejectUnauthorized: false` untuk host Supabase |
| Jam display tidak sesuai | Zona waktu | Set `STORE_TIMEZONE=Asia/Jakarta` |
| Nomor mulai dari 1 padahal hari ini sudah ada transaksi | Tanggal server berbeda | Periksa zona waktu dan `queue_date` di database |

## 7. Catatan arsitektur

- Autentikasi memakai JWT HttpOnly di atas tabel `users` (bcrypt), bukan Supabase Auth.
  Ini menjaga aplikasi tetap dapat berjalan penuh tanpa ketergantungan GoTrue, dan
  skema tetap kompatibel dengan Postgres Supabase.
- Server terhubung sebagai owner database, sehingga RLS tidak membatasi query server.
  RLS di `db/policies.sql` melindungi akses lewat API Supabase (anon/authenticated).
- Pembayaran QRIS/transfer adalah pencatatan manual; tidak ada klaim verifikasi
  payment gateway.
