import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Tidak memiliki akses." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Hanya admin dapat mengunggah foto." }, { status: 403 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "File tidak ditemukan." }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return Response.json({ error: "Format harus JPG, PNG, atau WEBP." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Ukuran maksimal 4 MB." }, { status: 400 });

  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const filename = `${randomUUID()}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey) {
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { error } = await supabase.storage.from("menu").upload(filename, buffer, {
      contentType: file.type,
      upsert: false,
    });
    if (error) {
      console.error("upload storage", error);
      return Response.json({ error: "Gagal mengunggah ke storage." }, { status: 500 });
    }
    const { data } = supabase.storage.from("menu").getPublicUrl(filename);
    return Response.json({ url: data.publicUrl });
  }

  try {
    const dir = join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, filename), buffer);
    return Response.json({ url: `/uploads/${filename}` });
  } catch (error) {
    console.error("upload lokal", error);
    return Response.json(
      { error: "Penyimpanan lokal tidak tersedia. Konfigurasikan Supabase Storage untuk produksi." },
      { status: 500 }
    );
  }
}
