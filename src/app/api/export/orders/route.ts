import { getSession } from "@/lib/auth";
import { searchOrders } from "@/lib/queries";
import { todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

function csvCell(value: unknown) {
  const text = String(value ?? "");
  if (/[",\n;]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return new Response("Tidak memiliki akses", { status: 403 });
  }

  const url = new URL(request.url);
  const from = url.searchParams.get("from") || todayISO();
  const to = url.searchParams.get("to") || from;
  const q = url.searchParams.get("q") || "";
  const status = url.searchParams.get("status") || "ALL";
  const method = url.searchParams.get("method") || "ALL";

  const { orders } = await searchOrders({ from, to, q, status, method, limit: 500 });

  const header = [
    "No. Transaksi",
    "Antrean",
    "Tanggal",
    "Waktu",
    "Kasir",
    "Item",
    "Subtotal",
    "Total",
    "Metode",
    "Status",
  ];

  const rows = orders.map((order) => [
    order.order_no,
    `A-${String(order.queue_number).padStart(3, "0")}`,
    order.queue_date,
    new Date(order.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }),
    order.cashier_name ?? "",
    (order.items ?? []).map((item) => `${item.quantity}x ${item.product_name}`).join("; "),
    order.subtotal,
    order.total,
    order.payment_method ?? "",
    order.status,
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const filename = `transaksi-${from}-${to}.csv`;

  return new Response("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
