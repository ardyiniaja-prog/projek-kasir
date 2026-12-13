# Mie Ayam POS — Kasir & Layar Antrean

Sistem kasir dan display antrean digital untuk usaha mie ayam. Satu aplikasi Next.js
melayani dua antarmuka yang terhubung ke satu database: **meja kasir** untuk staf dan
**layar antrean 16:9** untuk pelanggan.

Aplikasi ini berjalan nyata: transaksi, pembayaran, nomor antrean, perubahan status,
upload foto, dan sinkronisasi layar semuanya tersimpan di PostgreSQL — bukan data dummy.

| Halaman | URL lokal | Keterangan |
| --- | --- | --- |
| Kasir | `http://localhost:3000/kasir` | POS, keranjang, pembayaran, struk |
| Papan pesanan | `http://localhost:3000/kasir/pesanan` | Panggil & ubah status pesanan |
| Riwayat | `http://localhost:3000/kasir/riwayat` | Cari & filter transaksi |
| Admin | `http://localhost:3000/admin` | Dashboard, menu, transaksi, antrean, pengaturan |
| Display | `http://localhost:3000/display` | Layar pelanggan (1920×1080) |

## Tangkapan layar

| | |
| --- | --- |
| ![Login](docs/screenshots/01-login.png) | ![Dashboard](docs/screenshots/02-admin-dashboard.png) |
| ![Kasir](docs/screenshots/04-kasir-cart.png) | ![Pembayaran](docs/screenshots/06b-payment-change.png) |
| ![Struk](docs/screenshots/07-struk.png) | ![Papan pesanan](docs/screenshots/09-orders-board.png) |
| ![Display](docs/screenshots/10-display-called.png) | ![Menu](docs/screenshots/16-admin-menu.png) |

## Fitur

**Kasir**
- Katalog dengan kategori, pencarian, foto, harga, dan status ketersediaan.
- Keranjang: tambah/kurangi/hapus, catatan per item (`Tanpa sawi`, `Ekstra ayam`, …),
  catatan pesanan, subtotal otomatis.
- Pembayaran tunai dengan validasi uang kurang dan hitung kembalian otomatis.
- QRIS/transfer dicatat sebagai **konfirmasi manual** (bukan klaim verifikasi gateway).
- Struk dengan nomor transaksi, nomor antrean, rincian item, metode, dan kembalian.
- Papan pesanan Kanban: Menunggu → Dipanggil → Diproses → Selesai, plus pembatalan
  dengan refund tercatat.
- Riwayat transaksi dengan pencarian, filter tanggal/status/metode, dan ekspor CSV (admin).

**Display antrean**
- Layout 16:9: 45% antrean di kiri, 55% foto makanan cinematic di kanan.
- Nomor dipanggil tampil dominan; daftar antrean bergerak halus dari bawah ke atas.
- Notifikasi suara (nada + pengumuman Bahasa Indonesia) setelah audio diaktifkan.
- Jam digital, nama usaha, logo, pesan pelanggan, indikator koneksi.
- Foto utama dan identitas usaha dapat diganti dari admin.
- Tanpa scroll pada 1920×1080; tetap terbaca dari jarak jauh.

**Admin**
- Dashboard omzet, transaksi, antrean aktif, grafik 7 hari, metode bayar, menu terlaris.
- CRUD menu + kategori, upload foto, atur harga/ketersediaan, nonaktifkan menu.
- Daftar transaksi, filter, ekspor CSV.
- Kelola antrean: panggil/proses, atur nomor berikutnya, reset harian dengan pengaman.
- Pengaturan usaha: nama, tagline, logo, foto cinematic, alamat, jam buka, pesan display,
  nada notifikasi, dan pengumuman suara.

## Arsitektur

```
Browser kasir / display
        │  HTML + Server Actions (cookie sesi HttpOnly)
        ▼
Next.js 15 (App Router, React 19, Tailwind CSS)
        │  pg (server-only)
        ▼
PostgreSQL / Supabase
  ├─ fungsi atomik: next_queue_number, create_pos_order, set_order_status
  └─ NOTIFY pos_events  ──►  SSE /api/events  ──►  kasir & display
                              atau Supabase Realtime (queue_board)
```

- **Auth**: sesi JWT HS256 di cookie `pos_session` (12 jam), password bcrypt, role
  `admin`/`cashier`. Middleware menjaga `/admin/*` dan `/kasir/*`; admin layout juga
  memeriksa role di server.
- **Database**: 8 tabel inti + `activity_logs` dan `queue_board` (sinyal realtime tanpa
  data pribadi). Harga dan nama produk disimpan sebagai snapshot di `order_items`.
- **Nomor antrean**: `A-001`, unik per `queue_date`; counter dinaikkan atomik lewat
  `insert … on conflict do update`, sehingga dua kasir tidak mendapat nomor sama.
- **Realtime**: SSE default (Postgres `LISTEN/NOTIFY`). Jika `NEXT_PUBLIC_SUPABASE_URL`
  dan anon key diisi, browser memakai Supabase Realtime pada `queue_board`.
- **Pembayaran**: tunai validasi di server; QRIS/transfer wajib centang konfirmasi dan
  disimpan sebagai `PAID` dengan catatan konfirmasi manual.

## Menjalankan lokal

Prasyarat: Node.js 22+, PostgreSQL 14+.

```bash
npm install
cp .env.example .env.local
# isi DATABASE_URL + AUTH_SECRET (openssl rand -hex 32)

npm run db:setup     # menerapkan db/schema.sql
npm run db:seed      # kategori, 11 menu, 2 akun demo
npm run dev          # http://localhost:3000
```

Produksi lokal:

```bash
npm run build
npm start
```

Akun demo (ganti sebelum produksi):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@mieayam.id` | `admin123` |
| Kasir | `kasir@mieayam.id` | `kasir123` |

Kartu akun demo di halaman login ada di `src/app/login/login-form.tsx` — hapus blok
tersebut sebelum go-live.

## Environment

| Variabel | Wajib | Fungsi |
| --- | --- | --- |
| `DATABASE_URL` | ya | Koneksi PostgreSQL/Supabase (server-only) |
| `AUTH_SECRET` | ya | Kunci tanda tangan JWT; minimal 32 byte acak |
| `NEXT_PUBLIC_SUPABASE_URL` | opsional | Mengaktifkan Supabase Realtime di browser |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | opsional | Anon key (aman publik, bukan service key) |
| `SUPABASE_URL` | opsional | Upload foto ke Supabase Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | opsional | **Server-only**; jangan pernah ke browser |
| `STORE_TIMEZONE` | tidak | Default `Asia/Jakarta` |

Tanpa env Supabase, upload disimpan di `public/uploads` dan disajikan lewat route
`/uploads/[file]` (file yang ditulis setelah build tetap terbaca).

## Aturan antrean

- Nomor dibuat **setelah pembayaran tersimpan**, dalam transaksi database yang sama.
- Format `A-001` … `A-9999`; unik per tanggal operasional
  (`unique (queue_date, queue_number)`).
- Tanggal operasional mengikuti `STORE_TIMEZONE` (default Asia/Jakarta).
- Transaksi batal tetap memakai nomornya; nomor tidak pernah dipakai ulang.
- Reset ke 0 hanya boleh saat belum ada transaksi pada tanggal itu. Mengatur nomor
  berikutnya harus lebih besar dari nomor terakhir (dijaga fungsi database).
- Dua kasir bersamaan diuji: menghasilkan `A-002` dan `A-003` tanpa duplikasi.

## Pengujian

`npm run typecheck` dan `npm run build` bersih. Alur yang sudah diuji end-to-end:

- Login admin & kasir, proteksi route dan role.
- Tambah/edit/hapus menu, upload foto (200 OK), perubahan harga.
- Transaksi tunai Rp 35.000, uang Rp 100.000, kembalian Rp 65.000.
- Validasi uang kurang dan QRIS tanpa centang konfirmasi (tombol terkunci).
- QRIS dengan konfirmasi manual + referensi.
- Dua transaksi simultan → nomor unik.
- Panggil nomor → display berubah < 3 detik; status proses/selesai ikut tersinkron.
- Display kehilangan koneksi → badge “Menyambung ulang”; setelah online, data
  tersinkron ulang tanpa refresh.
- Pembatalan → pembayaran `REFUNDED`; transaksi berikutnya tidak memakai nomor lama.
- Counter tanggal berikutnya mulai dari 1; reset ditolak saat antrean masih ada.
- Layout mobile 390 px tanpa overflow horizontal; display 1920×1080 tanpa scroll.
- Ekspor CSV admin berhasil.

Detail bukti dan skenario ada di [`docs/TESTING.md`](docs/TESTING.md).

## Deployment

Panduan Supabase + Vercel + subdomain ada di [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
Ringkasnya: jalankan `db/schema.sql` lalu `db/policies.sql`, isi environment Vercel,
deploy, lalu arahkan `kasir.domain.com` dan `antrian.domain.com` ke project yang sama.
Middleware mengenali host `kasir.*` dan `antrian.*` secara otomatis.

## Struktur

```
db/schema.sql          skema, fungsi atomik, trigger queue_board
db/policies.sql        RLS + publikasi Realtime (Supabase)
scripts/               runner migrasi & seed
src/app/(app)/kasir    POS, papan pesanan, riwayat, struk
src/app/(app)/admin    dashboard, menu, transaksi, antrean, pengaturan
src/app/display        layar antrean cinematic
src/app/api            SSE, snapshot display, upload, ekspor CSV
src/actions            server actions tervalidasi (zod)
src/lib                db, auth, queries, realtime, audio, format
public/images          foto menu & hero
docs/                  deployment, testing, tangkapan layar
```

## Batasan yang disengaja

- QRIS dan transfer **tidak** terverifikasi otomatis; tidak ada integrasi payment
  gateway. Kasir wajib mengonfirmasi dana masuk.
- Supabase Auth (GoTrue) tidak dipakai; autentikasi berupa JWT atas tabel `users`.
  Skema tetap kompatibel dengan Postgres/Supabase, dan `db/policies.sql` disiapkan
  untuk akses API Supabase.
- SSE cocok untuk satu server Node. Untuk Vercel/serverless, aktifkan Supabase
  Realtime (`queue_board`) agar display tetap menerima perubahan.
- RLS tidak berlaku untuk koneksi server (owner). Kunci `DATABASE_URL` harus dijaga;
  RLS melindungi akses anon/authenticated lewat API Supabase.
