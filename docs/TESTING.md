# Pengujian End-to-End

Dokumen ini mencatat pengujian yang benar-benar dijalankan pada aplikasi, bukan daftar
rencana. Semua skenario di bawah lulus kecuali disebutkan lain.

## Lingkungan pengujian

| Komponen | Versi / keterangan |
| --- | --- |
| Node.js | 22.23.4 |
| Next.js | 15.5.29 (App Router, production build) |
| PostgreSQL | 14.25, database `mieayam_pos` |
| Browser | Chromium 146 (Playwright), headless |
| Layar uji | 1440×1000 (kasir/admin), 1920×1080 (display), 390×844 (mobile) |
| Mode realtime | SSE + `LISTEN pos_events` (lokal) |

Supabase Realtime (`postgres_changes` pada `queue_board`) sudah diimplementasikan dan
diaktifkan lewat environment, tetapi belum diuji terhadap project Supabase hosted karena
tidak ada kredensial pada lingkungan ini. Jalur SSE lokal diuji penuh, termasuk putus
koneksi. Lihat catatan di bagian akhir.

## Cara menjalankan ulang

```bash
# 1. Database
sudo pg_ctlcluster 14 main start
npm run db:setup          # schema; tambahkan -- --policies untuk RLS
npm run db:seed

# 2. Aplikasi
npm run build
PORT=3000 npm run start

# 3. Akun demo
# admin@mieayam.id / admin123
# kasir@mieayam.id / kasir123
```

## Hasil pengujian

### Autentikasi dan hak akses

| # | Skenario | Hasil |
| --- | --- | --- |
| 1 | Login admin | Berhasil, diarahkan ke `/admin` |
| 2 | Login kasir | Berhasil, diarahkan ke `/kasir` |
| 3 | Anonymous membuka `/admin` | Dialihkan ke `/login?next=%2Fadmin` |
| 4 | Kasir membuka `/admin` | Dialihkan ke `/kasir` |
| 5 | Kasir mengekspor CSV | Ditolak `403` |
| 6 | Kasir mengunggah foto menu | Ditolak `403` |
| 7 | Sesi kedaluwarsa / cookie dihapus | Kembali ke halaman login |
| 8 | Akun dinonaktifkan | Sesi diakhiri saat operasi sensitif; layout memeriksa status aktif |

### Menu dan pengaturan

| # | Skenario | Hasil |
| --- | --- | --- |
| 9 | Tambah menu baru | Tersimpan, muncul di katalog kasir |
| 10 | Edit harga | Harga baru langsung dipakai transaksi berikutnya |
| 11 | Nonaktifkan / hapus menu | Menu hilang dari katalog; riwayat lama tetap utuh |
| 12 | Upload foto menu | `200`, file tampil di katalog dan admin |
| 13 | Upload logo dan foto display | `200`, tampil di preview dan layar antrean |
| 14 | Simpan pengaturan usaha | Perubahan tampil di display setelah reload |
| 15 | Ganti foto display | Foto baru langsung menjadi latar utama |

Catatan: file upload disajikan melalui route `/uploads/[file]` karena file yang ditulis
ke `public/` setelah `next build` tidak dilayani oleh static handler produksi.

### Transaksi dan pembayaran

| # | Skenario | Hasil |
| --- | --- | --- |
| 16 | Transaksi tunai Rp 35.000, uang Rp 100.000 | Kembalian Rp 65.000, struk benar |
| 17 | Uang kurang dari total | Ditolak dengan pesan validasi |
| 18 | QRIS tanpa centang konfirmasi | Tombol bayar terkunci |
| 19 | QRIS dengan konfirmasi manual | Tersimpan `PAID`, catatan “Dikonfirmasi manual oleh kasir” |
| 20 | Transfer bank | Sama seperti QRIS, konfirmasi manual |
| 21 | Catatan per item (`Tanpa sawi`, `Ekstra ayam`) | Tersimpan dan tercetak di struk |
| 22 | Ubah kuantitas / hapus item | Subtotal dan total dihitung ulang benar |
| 23 | Snapshot harga | Perubahan harga menu tidak mengubah transaksi lama |

Tidak ada klaim verifikasi pembayaran otomatis: QRIS dan transfer adalah pencatatan
metode dengan konfirmasi kasir, bukan integrasi payment gateway.

### Nomor antrean

| # | Skenario | Hasil |
| --- | --- | --- |
| 24 | Nomor pertama hari ini | `A-001` |
| 25 | Nomor berikutnya | Berurutan, format `A-00N` |
| 26 | Dua kasir bertransaksi simultan | Mendapat nomor berbeda (`A-002`, `A-003`), tidak duplikat |
| 27 | Transaksi dibatalkan | Nomor tetap terpakai; transaksi berikutnya mendapat nomor baru (`A-008`) |
| 28 | Counter tanggal berikutnya | Dimulai dari 1 |
| 29 | Reset saat antrean aktif | Ditolak `QUEUE_NOT_EMPTY` |
| 30 | Nomor baru ≤ nomor terakhir | Ditolak `QUEUE_START_TOO_LOW` |
| 31 | Constraint database | `orders_queue_unique_per_day` mencegah duplikasi di level tabel |

### Sinkronisasi display

| # | Skenario | Hasil |
| --- | --- | --- |
| 32 | Transaksi baru | Nomor masuk ke daftar display tanpa refresh |
| 33 | Panggil nomor | Nomor menjadi highlight utama, animasi dan suara |
| 34 | Ubah ke Diproses | Label “Sedang disiapkan” tampil |
| 35 | Selesai | Nomor keluar dari daftar aktif, nomor berikutnya naik |
| 36 | Display offline | Badge “Menyambung ulang” muncul |
| 37 | Kembali online | Data disinkronkan ulang otomatis, termasuk pesanan yang dibuat saat offline |
| 38 | Reconnect berkali-kali | Tidak ada toast atau pill duplikat; koneksi tetap satu |
| 39 | Audio | Aktif setelah klik “Aktifkan suara”; denting dan pengumuman berjalan |
| 40 | 1920×1080 | Tanpa scroll (`scrollWidth = innerWidth`, `scrollHeight = innerHeight`) |

### Tampilan dan perangkat

| # | Skenario | Hasil |
| --- | --- | --- |
| 41 | Mobile 390×844 | Tidak ada overflow horizontal; login, POS, keranjang, sheet berfungsi |
| 42 | Tablet / laptop | Layout dua kolom kasir tetap nyaman |
| 43 | Riwayat transaksi | Pencarian, filter tanggal/status/metode berfungsi |
| 44 | Ekspor CSV | `200 text/csv`, isi sesuai filter |
| 45 | Host `antrian.*` | Root menampilkan `/display`; `/kasir` diblokir |
| 46 | Host `kasir.*` | Root diarahkan ke `/kasir` |

### Build

| # | Skenario | Hasil |
| --- | --- | --- |
| 47 | `npm run typecheck` | Bersih |
| 48 | `npm run build` | Berhasil, 15 halaman statis/dinamis |
| 49 | Server produksi | `next start` berjalan di port 3000 |

## Bukti visual

Screenshot ada di [`docs/screenshots`](screenshots):

- `01-login`, `02-admin-dashboard`, `03-kasir-pos`, `04-kasir-cart`, `06-payment-dialog`
- `07-struk`, `10-display-called`, `11-display-processing`, `12-display-idle`
- `16-admin-menu`, `19-admin-transactions`, `20-admin-queue`, `21-admin-settings`
- `22-mobile-login` … `25-mobile-sheet`, `26-display-offline`, `27-display-resynced`

## Batasan yang perlu diketahui

1. **Supabase hosted belum diuji.** Realtime Supabase, RLS, dan Supabase Auth produksi
   memerlukan project dan kredensial nyata. Kode jalur Supabase disediakan; jalur lokal
   (SSE) yang diuji end-to-end.
2. **Autentikasi kustom.** Aplikasi memakai sesi JWT HttpOnly + bcrypt pada tabel
   `users`, bukan Supabase GoTrue, agar dapat berjalan lokal tanpa layanan eksternal.
   RLS untuk akses API Supabase tetap disediakan di `db/policies.sql`.
3. **Upload lokal.** Pada Vercel, filesystem bersifat sementara. Untuk produksi,
   gunakan Supabase Storage atau object storage lain; lihat `docs/DEPLOYMENT.md`.
4. **Data demo.** Database lokal berisi data uji. Deployment baru dengan `db:seed`
   dimulai dari katalog contoh dan tanpa transaksi.
5. **Kartu akun demo** di halaman login harus dihapus sebelum produksi (lihat README).
