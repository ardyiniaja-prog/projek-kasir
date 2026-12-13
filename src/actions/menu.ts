"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity, one, query } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(80),
  category_id: z.string().uuid(),
  price: z.number().int().min(0).max(10_000_000),
  description: z.string().trim().max(240).optional().nullable(),
  image_url: z.string().trim().max(500).optional().nullable(),
  is_available: z.boolean().default(true),
  sort_order: z.number().int().min(0).max(999).default(0),
});

export type ProductInput = z.infer<typeof productSchema>;
export type ActionResult = { ok: boolean; error?: string; id?: string };

function revalidateAll() {
  revalidatePath("/admin/menu");
  revalidatePath("/kasir");
  revalidatePath("/admin");
}

export async function saveProduct(input: ProductInput): Promise<ActionResult> {
  const user = await requireActiveUser(["admin"]);
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data menu tidak valid." };
  const data = parsed.data;

  try {
    if (data.id) {
      const row = await one<{ id: string }>(
        `update public.products set
           name = $2, category_id = $3, price = $4, description = $5,
           image_url = $6, is_available = $7, sort_order = $8
         where id = $1 returning id`,
        [
          data.id,
          data.name,
          data.category_id,
          data.price,
          data.description || null,
          data.image_url || null,
          data.is_available,
          data.sort_order,
        ]
      );
      if (!row) return { ok: false, error: "Menu tidak ditemukan." };
      await logActivity({ userId: user.id, action: "menu.updated", entity: "product", entityId: data.id });
      revalidateAll();
      return { ok: true, id: data.id };
    }

    const row = await one<{ id: string }>(
      `insert into public.products (name, category_id, price, description, image_url, is_available, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7) returning id`,
      [
        data.name,
        data.category_id,
        data.price,
        data.description || null,
        data.image_url || null,
        data.is_available,
        data.sort_order,
      ]
    );
    await logActivity({ userId: user.id, action: "menu.created", entity: "product", entityId: row?.id });
    revalidateAll();
    return { ok: true, id: row?.id };
  } catch (error) {
    console.error("saveProduct", error);
    return { ok: false, error: "Gagal menyimpan menu." };
  }
}

export async function toggleProduct(id: string, isAvailable: boolean): Promise<ActionResult> {
  const user = await requireActiveUser(["admin"]);
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Menu tidak valid." };
  await query(`update public.products set is_available = $2 where id = $1`, [id, isAvailable]);
  await logActivity({
    userId: user.id,
    action: isAvailable ? "menu.available" : "menu.unavailable",
    entity: "product",
    entityId: id,
  });
  revalidateAll();
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const user = await requireActiveUser(["admin"]);
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Menu tidak valid." };

  const used = await one<{ count: string }>(`select count(*)::text from public.order_items where product_id = $1`, [id]);
  if (Number(used?.count ?? 0) > 0) {
    await query(`update public.products set is_available = false where id = $1`, [id]);
    revalidateAll();
    return {
      ok: false,
      error: "Menu ini sudah pernah terjual, jadi dinonaktifkan (bukan dihapus) agar riwayat tetap utuh.",
    };
  }

  await query(`delete from public.products where id = $1`, [id]);
  await logActivity({ userId: user.id, action: "menu.deleted", entity: "product", entityId: id });
  revalidateAll();
  return { ok: true };
}

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(40),
  sort_order: z.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true),
});

export async function saveCategory(input: z.infer<typeof categorySchema>): Promise<ActionResult> {
  const user = await requireActiveUser(["admin"]);
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Nama kategori tidak valid." };
  const data = parsed.data;

  try {
    if (data.id) {
      await query(`update public.categories set name = $2, sort_order = $3, is_active = $4 where id = $1`, [
        data.id,
        data.name,
        data.sort_order,
        data.is_active,
      ]);
      await logActivity({ userId: user.id, action: "category.updated", entity: "category", entityId: data.id });
      revalidateAll();
      return { ok: true, id: data.id };
    }
    const row = await one<{ id: string }>(
      `insert into public.categories (name, sort_order, is_active) values ($1, $2, $3) returning id`,
      [data.name, data.sort_order, data.is_active]
    );
    await logActivity({ userId: user.id, action: "category.created", entity: "category", entityId: row?.id });
    revalidateAll();
    return { ok: true, id: row?.id };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("categories_name_lower_key")) return { ok: false, error: "Nama kategori sudah dipakai." };
    console.error("saveCategory", error);
    return { ok: false, error: "Gagal menyimpan kategori." };
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await requireActiveUser(["admin"]);
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Kategori tidak valid." };

  const count = await one<{ count: string }>(`select count(*)::text from public.products where category_id = $1`, [id]);
  if (Number(count?.count ?? 0) > 0) {
    return { ok: false, error: "Kategori masih memiliki menu. Pindahkan atau hapus menunya dulu." };
  }

  await query(`delete from public.categories where id = $1`, [id]);
  await logActivity({ userId: user.id, action: "category.deleted", entity: "category", entityId: id });
  revalidateAll();
  return { ok: true };
}
