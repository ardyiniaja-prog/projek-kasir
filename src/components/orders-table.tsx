import Link from "next/link";
import { ChevronRight, ReceiptText } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDate, formatIDR, formatTime, queueLabel } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/status";
import type { Order } from "@/lib/types";

function methodLabel(method: Order["payment_method"]) {
  if (method === "CASH") return "Tunai";
  if (method === "QRIS") return "QRIS";
  if (method === "TRANSFER") return "Transfer";
  return "—";
}

export function OrdersTable({
  orders,
  showCashier = false,
  compact = false,
}: {
  orders: Order[];
  showCashier?: boolean;
  compact?: boolean;
}) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sand text-forest-700/50">
          <ReceiptText size={20} />
        </span>
        <p className="text-[13px] font-bold text-forest-900">Belum ada transaksi</p>
        <p className="max-w-[280px] text-[11.5px] leading-relaxed text-muted">
          Transaksi yang cocok dengan filter akan muncul di sini.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        className={cn(
          "hidden items-center gap-3 border-b border-forest-900/[0.06] px-4 py-2.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted sm:grid",
          compact
            ? "grid-cols-[70px_1fr_98px_82px_18px]"
            : "grid-cols-[86px_1fr_54px_92px_110px_92px_22px]"
        )}
      >
        <span>Waktu</span>
        <span>Pesanan</span>
        {!compact && <span className="text-center">Item</span>}
        {!compact && <span>Metode</span>}
        <span className="text-right">Total</span>
        <span className="text-center">Status</span>
        <span />
      </div>

      <div className="divide-y divide-forest-900/[0.05]">
        {orders.map((order) => {
          const status = ORDER_STATUS[order.status];
          const itemSummary = (order.items ?? [])
            .map((item) => `${item.quantity}× ${item.product_name}`)
            .join(" · ");
          return (
            <Link
              key={order.id}
              href={`/kasir/struk/${order.id}`}
              className={cn(
                "grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 transition hover:bg-forest-50/60",
                compact
                  ? "sm:grid-cols-[70px_1fr_98px_82px_18px]"
                  : "sm:grid-cols-[86px_1fr_54px_92px_110px_92px_22px]"
              )}
            >
              <span className="hidden text-[10.5px] text-muted sm:block">
                <span className="block font-semibold text-forest-800">{formatTime(order.created_at)}</span>
                {formatDate(order.created_at)}
              </span>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="num shrink-0 rounded-md bg-forest-800 px-1.5 py-0.5 text-[10px] font-extrabold text-cream">
                    {queueLabel(order.queue_number)}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-forest-950">{order.order_no}</span>
                </div>
                <p className="mt-0.5 truncate text-[10.5px] text-muted">{itemSummary || "—"}</p>
                {showCashier && (
                  <p className="mt-0.5 text-[9.5px] text-muted/70">Kasir: {order.cashier_name ?? "—"}</p>
                )}
              </div>

              {!compact && (
                <span className="hidden text-center text-[10.5px] font-semibold text-forest-800 sm:block">
                  {order.item_count}
                </span>
              )}

              {!compact && (
                <span className="hidden text-[10.5px] font-medium text-forest-800 sm:block">
                  {methodLabel(order.payment_method)}
                </span>
              )}

              <span className="num text-right text-[12px] font-extrabold text-forest-950">
                {formatIDR(order.total)}
              </span>

              <span className="hidden justify-center sm:flex">
                <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", status.badge)}>
                  {status.label}
                </span>
              </span>

              <ChevronRight size={14} className="hidden text-muted/40 sm:block" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
