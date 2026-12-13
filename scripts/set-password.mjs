#!/usr/bin/env node
/**
 * Mengganti kata sandi pengguna.
 * Pemakaian: node scripts/set-password.mjs <email> <password-baru>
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
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch {
  /* .env.local optional */
}

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error("Pemakaian: node scripts/set-password.mjs <email> <password-baru>");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Kata sandi minimal 8 karakter.");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diisi.");
  process.exit(1);
}

const needsSsl = /supabase\.(co|com)|sslmode=require/.test(process.env.DATABASE_URL);
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});

await client.connect();
const hash = await bcrypt.hash(password, 10);
const result = await client.query(
  "update public.users set password_hash = $1, updated_at = now() where lower(email) = lower($2) returning email, role",
  [hash, email]
);
await client.end();

if (result.rowCount === 0) {
  console.error(`Pengguna ${email} tidak ditemukan.`);
  process.exit(1);
}
console.log(`✓ Kata sandi ${result.rows[0].email} (${result.rows[0].role}) diperbarui.`);
