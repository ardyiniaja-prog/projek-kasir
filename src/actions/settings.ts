"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity, query } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

const settingsSchema = z.object({
  store_name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(140),
  logo_url: z.string().trim().max(500).nullable(),
  hero_image_url: z.string().trim().min(1).max(500),
  address: z.string().trim().max(200).nullable(),
  phone: z.string().trim().max(30).nullable(),
  open_hours: z.string().trim().max(80),
  display_message: z.string().trim().max(200),
  sound_enabled: z.boolean(),
  announce_voice: z.boolean(),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

export async function saveStoreSettings(input: SettingsInput) {
  const user = await requireActiveUser(["admin"]);
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Pengaturan tidak valid." };
  const data = parsed.data;

  try {
    await query(
      `update public.store_settings set
         store_name = $1, tagline = $2, logo_url = $3, hero_image_url = $4,
         address = $5, phone = $6, open_hours = $7, display_message = $8,
         sound_enabled = $9, announce_voice = $10
       where id = 1`,
      [
        data.store_name,
        data.tagline,
        data.logo_url || null,
        data.hero_image_url,
        data.address || null,
        data.phone || null,
        data.open_hours,
        data.display_message,
        data.sound_enabled,
        data.announce_voice,
      ]
    );

    await logActivity({ userId: user.id, action: "settings.updated", entity: "store_settings", entityId: "1" });
    revalidatePath("/display");
    revalidatePath("/admin/pengaturan");
    revalidatePath("/admin/antrian");
    revalidatePath("/kasir");
    return { ok: true as const };
  } catch (error) {
    console.error("saveStoreSettings", error);
    return { ok: false as const, error: "Gagal menyimpan pengaturan." };
  }
}

export async function updateDisplaySound(sound_enabled: boolean, announce_voice: boolean) {
  const user = await requireActiveUser(["admin"]);
  await query(`update public.store_settings set sound_enabled = $1, announce_voice = $2 where id = 1`, [
    sound_enabled,
    announce_voice,
  ]);
  await logActivity({
    userId: user.id,
    action: "settings.sound_updated",
    entity: "store_settings",
    entityId: "1",
    meta: { sound_enabled, announce_voice },
  });
  revalidatePath("/display");
  revalidatePath("/admin/antrian");
  return { ok: true as const };
}
