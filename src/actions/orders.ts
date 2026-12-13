"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity, one } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import type { OrderStatus } from "@/lib/types";

const itemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
  note: z.string().trim().max(140).optional().nullable(),
});

const createSchema = z.object({
  items: z.array(itemSchema).min(1).max(40),
  method: z.enum(["CASH", "QRIS", "TRANSFER"]),
  cashReceived: z.number().int().min(0).max(100_000_000).nullable().optional(),
  note: z.string().trim().max(280).optional().nullable(),
  customerName: z.string().trim().max(80).optional().nullable(),
  reference: z.string().trim().max(80).optional().nullable(),
  confirmManual: z.boolean().optional(),
});

export type CreateOrderInput = z.infer<typeof createSchema>;

export type CreateOrderResult =
  | { ok: true; orderId: string; orderNo: string; queueNumber: number }
  | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  CART_EMPTY: "Keranjang masih kosong.",
  CART_TOO_LARGE: "Terlalu banyak jenis pesanan dalam satu transaksi.",
  INVALID_QUANTITY: "Jumlah pesanan tidak valid.",
  PRODUCT_NOT_FOUND: "Ada menu yang sudah tidak tersedia. Muat ulang halaman.",
  INSUFFICIENT_CASH: "Uang tunai kurang dari total pembayaran.",
  PAYMENT_NOT_CONFIRMED: "Konfirmasi pembayaran belum dicentang.",
  ORDER_NOT_FOUND: "Pesanan tidak ditemukan.",
};

function friendlyError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.startsWith("PRODUCT_UNAVAILABLE:")) {
    return `${raw.split(":")[1]} sedang habis. Hapus dari keranjang untuk melanjutkan.`;
  }
  if (raw.startsWith("INVALID_STATUS_TRANSITION")) {
    return "Status pesanan sudah berubah. Muat ulang daftar pesanan.";
  }
  for (const [code, message] of Object.entries(MESSAGES)) {
    if (raw.includes(code)) return message;
  }
  console.error("order error", error);
  return "Transaksi gagal diproses. Coba lagi.";
}

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const user = await requireActiveUser();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data pesanan tidak valid." };

  const data = parsed.data;

  try {
    const row = await one<{ id: string; order_no: string; queue_number: number }>(
      `select * from public.create_pos_order($1, $2::jsonb, $3::payment_method, $4, $5, $6, $7, $8)`,
      [
        user.id,
        JSON.stringify(data.items),
        data.method,
        data.cashReceived ?? null,
        data.note ?? null,
        data.customerName ?? null,
        data.confirmManual ?? false,
        data.reference ?? null,
      ]
    );

    if (!row) return { ok: false, error: "Transaksi gagal dibuat." };

    await logActivity({
      userId: user.id,
      action: "order.created",
      entity: "order",
      entityId: row.id,
      meta: { queue: row.queue_number, total_method: data.method },
    });

    revalidatePath("/kasir/pesanan");
    revalidatePath("/admin");
    revalidatePath("/admin/antrian");
    revalidatePath("/admin/transaksi");

    return { ok: true, orderId: row.id, orderNo: row.order_no, queueNumber: row.queue_number };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

const statusSchema = z.enum(["WAITING", "CALLED", "PROCESSING", "COMPLETED", "CANCELLED"]);

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const user = await requireActiveUser();
  const id = z.string().uuid().safeParse(orderId);
  const next = statusSchema.safeParse(status);
  if (!id.success || !next.success) return { ok: false as const, error: "Permintaan tidak valid." };

  try {
    const row = await one<{ status: OrderStatus }>(`select * from public.set_order_status($1, $2::order_status, $3)`, [
      id.data,
      next.data,
      user.id,
    ]);

    revalidatePath("/kasir/pesanan");
    revalidatePath("/kasir/riwayat");
    revalidatePath("/admin");
    revalidatePath("/admin/antrian");
    revalidatePath("/admin/transaksi");

    return { ok: true as const, status: row?.status ?? next.data };
  } catch (error) {
    return { ok: false as const, error: friendlyError(error) };
  }
}
