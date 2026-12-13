#!/usr/bin/env node
/**
 * Seed data awal: akun staf, kategori, menu, pengaturan usaha.
 * Idempoten — aman dijalankan berulang.
 * Pemakaian: npm run db:seed
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import bcrypt from "bcryptjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

try {
  const raw = readFileSync(join(root, ".env.local"), "utf8");
  for (const line of raw.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL belum diisi.");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: url,
  ssl: /supabase\.(co|com)|sslmode=require/.test(url) ? { rejectUnauthorized: false } : undefined,
});
await client.connect();

const users = [
  { name: "Rina Admin", email: "admin@mieayam.id", password: "admin123", role: "admin" },
  { name: "Siti Kasir", email: "kasir@mieayam.id", password: "kasir123", role: "cashier" },
];

for (const u of users) {
  const hash = await bcrypt.hash(u.password, 10);
  await client.query(
    `insert into public.users (name, email, password_hash, role)
     values ($1, $2, $3, $4)
     on conflict (lower(email)) do update
       set name = excluded.name, password_hash = excluded.password_hash, role = excluded.role, is_active = true`,
    [u.name, u.email, hash, u.role]
  );
}

const categories = [
  { name: "Mie Ayam", sort: 1 },
  { name: "Pendamping", sort: 2 },
  { name: "Minuman", sort: 3 },
];

const categoryIds = {};
for (const c of categories) {
  const res = await client.query(
    `insert into public.categories (name, sort_order)
     values ($1, $2)
     on conflict (lower(name)) do update set sort_order = excluded.sort_order
     returning id, name`,
    [c.name, c.sort]
  );
  categoryIds[res.rows[0].name] = res.rows[0].id;
}

const products = [
  {
    cat: "Mie Ayam",
    name: "Mie Ayam Original",
    description: "Mie kuning kenyal, ayam kecap, sawi hijau, kuah kaldu bening.",
    price: 15000,
    image: "/images/mie-ayam-original.webp",
    sort: 1,
  },
  {
    cat: "Mie Ayam",
    name: "Mie Ayam Bakso",
    description: "Mie ayam dengan tiga bakso sapi rebus, gurih dan kenyal.",
    price: 20000,
    image: "/images/mie-ayam-bakso.webp",
    sort: 2,
  },
  {
    cat: "Mie Ayam",
    name: "Mie Ayam Ceker",
    description: "Ceker ayam empuk dimasak bumbu kecap pekat, manis gurih.",
    price: 21000,
    image: "/images/mie-ayam-ceker.webp",
    sort: 3,
  },
  {
    cat: "Mie Ayam",
    name: "Mie Ayam Pangsit",
    description: "Pangsit rebus lembut dan pangsit goreng renyah di atas mie.",
    price: 19000,
    image: "/images/mie-ayam-pangsit.webp",
    sort: 4,
  },
  {
    cat: "Mie Ayam",
    name: "Mie Ayam Spesial Komplit",
    description: "Bakso, pangsit, ceker, dan ayam dalam satu mangkuk.",
    price: 26000,
    image: "/images/mie-ayam-spesial.webp",
    sort: 5,
  },
  {
    cat: "Pendamping",
    name: "Bakso Sapi (5 pcs)",
    description: "Bakso sapi rebus dalam kuah kaldu, ditaburi seledri.",
    price: 12000,
    image: "/images/bakso-sapi.webp",
    sort: 1,
  },
  {
    cat: "Pendamping",
    name: "Pangsit Goreng",
    description: "Pangsit goreng renyah dengan saus asam manis.",
    price: 10000,
    image: "/images/pangsit-goreng.webp",
    sort: 2,
  },
  {
    cat: "Pendamping",
    name: "Tahu Bakso",
    description: "Tahu pong isi bakso sapi, digoreng hingga keemasan.",
    price: 9000,
    image: "/images/tahu-bakso.webp",
    sort: 3,
  },
  {
    cat: "Minuman",
    name: "Es Teh Manis",
    description: "Teh tubruk manis, disajikan dingin.",
    price: 5000,
    image: "/images/es-teh.webp",
    sort: 1,
  },
  {
    cat: "Minuman",
    name: "Es Jeruk",
    description: "Perasan jeruk peras segar dengan es batu.",
    price: 7000,
    image: "/images/es-jeruk.webp",
    sort: 2,
  },
  {
    cat: "Minuman",
    name: "Air Mineral",
    description: "Air mineral dingin 330 ml.",
    price: 4000,
    image: "/images/air-mineral.webp",
    sort: 3,
  },
];

for (const p of products) {
  await client.query(
    `insert into public.products (category_id, name, description, price, image_url, sort_order, is_available)
     select $1, $2, $3, $4, $5, $6, true
     where not exists (
       select 1 from public.products where category_id = $1 and lower(name) = lower($2)
     )`,
    [categoryIds[p.cat], p.name, p.description, p.price, p.image, p.sort]
  );
}

await client.query(
  `update public.store_settings set
     store_name = coalesce(nullif(store_name, ''), 'Mie Ayam Sedap'),
     tagline = coalesce(nullif(tagline, ''), 'Mie ayam kampung, kaldu asli setiap hari'),
     hero_image_url = coalesce(hero_image_url, '/images/hero.webp'),
     open_hours = coalesce(open_hours, 'Setiap hari, 09.00 – 21.00'),
     display_message = coalesce(display_message, 'Terima kasih telah memesan. Mohon menunggu nomor Anda dipanggil.')
   where id = 1`
);

const counts = await client.query(
  `select (select count(*) from public.products) as products,
          (select count(*) from public.categories) as categories,
          (select count(*) from public.users) as users`
);
console.log("✓ Seed selesai:", counts.rows[0]);
console.log("  Admin : admin@mieayam.id / admin123");
console.log("  Kasir : kasir@mieayam.id / kasir123");

await client.end();
