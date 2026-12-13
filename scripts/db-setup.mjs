#!/usr/bin/env node
/**
 * Menjalankan db/schema.sql ke DATABASE_URL.
 * Pemakaian: node scripts/db-setup.mjs [--policies]
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const envFile = join(root, ".env.local");
try {
  const raw = readFileSync(envFile, "utf8");
  for (const line of raw.split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {
  /* .env.local optional */
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL belum diisi. Salin .env.example menjadi .env.local.");
  process.exit(1);
}

const files = ["db/schema.sql"];
if (process.argv.includes("--policies")) files.push("db/policies.sql");

const needsSsl = /supabase\.(co|com)|sslmode=require/.test(url);
const client = new pg.Client({ connectionString: url, ssl: needsSsl ? { rejectUnauthorized: false } : undefined });

await client.connect();
for (const file of files) {
  const sql = readFileSync(join(root, file), "utf8");
  await client.query(sql);
  console.log(`✓ ${file} diterapkan`);
}
await client.end();
