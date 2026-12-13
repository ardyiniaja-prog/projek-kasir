# Skrip verifikasi

Folder ini berisi skrip Playwright yang dipakai saat pengembangan untuk memverifikasi
alur nyata pada aplikasi yang berjalan di `http://127.0.0.1:3000`.

Skrip ini **bukan test suite otomatis** yang idempoten: beberapa di antaranya membuat
transaksi, memanggil antrean, atau mengubah pengaturan. Jalankan hanya pada database uji.

Prasyarat:

```bash
npm run build
PORT=3000 npm run start
```

Contoh:

```bash
node tests/flow-cashier.mjs      # transaksi tunai + struk
node tests/flow-concurrent.mjs   # dua transaksi simultan
node tests/flow-lifecycle.mjs    # panggil → proses → selesai
node tests/flow-offline.mjs      # putus koneksi display
node tests/flow-rbac.mjs         # proteksi route dan role
```

Hasil pengujian yang sudah dijalankan dan buktinya ada di [`../docs/TESTING.md`](../docs/TESTING.md).
