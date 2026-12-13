"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity, one } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { todayISO } from "@/lib/format";

const resetSchema = z.object({
  mode: z.enum(["reset", "set_next"]),
  next: z.number().int().min(1).max(9999).optional(),
});

export async function resetQueue(input: z.infer<typeof resetSchema>) {
  const user = await requireActiveUser(["admin"]);
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Nomor tidak valid." };

  const date = todayISO();

  try {
    const row = await one<{ reset_queue_counter: number }>(
      `select public.reset_queue_counter($1, $2, $3, $4) as reset_queue_counter`,
      [date, parsed.data.next ?? 1, parsed.data.mode, user.id]
    );
    await logActivity({
      userId: user.id,
      action: "queue.reset",
      entity: "queue_counter",
      entityId: date,
      meta: { mode: parsed.data.mode, next: parsed.data.next },
    });
    revalidatePath("/admin/antrian");
    revalidatePath("/display");
    return { ok: true as const, lastNumber: row?.reset_queue_counter ?? 0 };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("QUEUE_NOT_EMPTY")) {
      return {
        ok: false as const,
        error: "Sudah ada transaksi hari ini. Gunakan “Atur nomor berikutnya” agar nomor tidak bertabrakan.",
      };
    }
    if (message.includes("QUEUE_START_TOO_LOW")) {
      const max = message.split(":")[1] ?? "";
      return {
        ok: false as const,
        error: `Nomor harus lebih besar dari nomor terakhir yang sudah terpakai (A-${String(max).padStart(3, "0")}).`,
      };
    }
    console.error("resetQueue", error);
    return { ok: false as const, error: "Gagal mengubah nomor antrean." };
  }
}
