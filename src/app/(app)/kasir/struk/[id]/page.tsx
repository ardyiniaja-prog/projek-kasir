import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, QrCode, ReceiptText, Banknote, Landmark, ShoppingBag } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getOrderById, getSettings } from "@/lib/queries";
import { formatDateTime, formatIDR, queueLabel } from "@/lib/format";
import { PAYMENT_METHOD, ORDER_STATUS } from "@/lib/status";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Struk" };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const [order, settings] = await Promise.all([getOrderById(id), getSettings()]);
  if (!order) notFound();

  const payment = order.payment_method ? PAYMENT_METHOD[order.payment_method] : null;
  const status = ORDER_STATUS[order.status];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-56px)] w-full max-w-[600px] flex-col px-4 py-6 lg:min-h-dvh lg:py-10">
      <div className="no-print mb-4 flex items-center justify-between">
        <Link href="/kasir" className="text-[12px] font-semibold text-muted transition hover:text-forest-800">
          ← Kembali ke kasir
        </Link>
        <Link
          href="/kasir/pesanan"
          className="flex items-center gap-1 text-[12px] font-semibold text-forest-700 transition hover:text-forest-900"
        >
          Papan pesanan <ArrowRight size={13} />
        </Link>
      </div>

      <div className="print-area overflow-hidden rounded-3xl border border-forest-900/[0.08] bg-white shadow-lift">
        <div className="flex flex-col items-center border-b border-forest-900/[0.06] bg-forest-50/60 px-6 py-6 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-forest-700 text-cream">
            <CheckCircle2 size={22} />
          </span>
          <h1 className="mt-3 text-[18px] font-extrabold tracking-tight text-forest-950">Pembayaran berhasil</h1>
          <p className="mt-1 text-[11.5px] text-muted">
            {settings.store_name} · {formatDateTime(order.created_at)}
          </p>
          <p className="num mt-2 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-forest-700 ring-1 ring-forest-900/10">
            {order.order_no}
          </p>
        </div>

        <div className="px-6 py-6">
          <div className="relative overflow-hidden rounded-2xl bg-forest-900 px-6 py-6 text-center text-cream">
            <div className="absolute inset-0 grain opacity-20" />
            <div className="relative">
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cream/50">Nomor antrean</p>
              <p className="num mt-1 text-[68px] font-extrabold leading-none tracking-tight">{queueLabel(order.queue_number)}</p>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[11.5px] text-cream/60">
                <Clock size={13} /> Mohon menunggu nomor dipanggil
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold ${status.badge}`}>{status.label}</span>
            {payment && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[10.5px] font-bold text-forest-800">
                {order.payment_method === "CASH" ? (
                  <Banknote size={11} />
                ) : order.payment_method === "QRIS" ? (
                  <QrCode size={11} />
                ) : (
                  <Landmark size={11} />
                )}
                {payment.label}
              </span>
            )}
          </div>

          <div className="mt-5 space-y-2.5 border-t border-dashed border-forest-900/15 pt-4">
            {order.items?.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 text-[12px]">
                <div className="min-w-0">
                  <p className="font-semibold text-forest-950">
                    <span className="num mr-1.5 text-forest-700">{item.quantity}×</span>
                    {item.product_name}
                  </p>
                  {item.note && <p className="mt-0.5 text-[10.5px] italic text-[#8a6a2f]">“{item.note}”</p>}
                </div>
                <span className="num shrink-0 font-semibold text-forest-900">{formatIDR(item.line_total)}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-dashed border-forest-900/15 pt-3 text-[12px]">
            <div className="flex justify-between text-muted">
              <span>Subtotal · {order.item_count} item</span>
              <span className="num font-semibold text-forest-900">{formatIDR(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-muted">
                <span>Diskon</span>
                <span className="num font-semibold text-ember">−{formatIDR(order.discount)}</span>
              </div>
            )}
            <div className="flex items-end justify-between border-t border-forest-900/[0.08] pt-2">
              <span className="font-bold text-forest-950">Total</span>
              <span className="num text-[20px] font-extrabold text-forest-950">{formatIDR(order.total)}</span>
            </div>
            {order.payment_method === "CASH" && order.cash_received !== null && (
              <>
                <div className="flex justify-between pt-1 text-muted">
                  <span>Tunai diterima</span>
                  <span className="num font-semibold text-forest-900">{formatIDR(order.cash_received)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Kembalian</span>
                  <span className="num font-semibold text-forest-900">{formatIDR(order.change_amount ?? 0)}</span>
                </div>
              </>
            )}
          </div>

          {order.note && (
            <p className="mt-4 rounded-xl bg-sand/60 px-3 py-2.5 text-[11.5px] text-forest-800">
              <span className="font-bold">Catatan:</span> {order.note}
            </p>
          )}

          <div className="mt-4 flex items-center justify-between rounded-xl border border-forest-900/[0.08] px-3 py-2.5 text-[11px] text-muted">
            <span className="flex items-center gap-1.5">
              <ShoppingBag size={12} /> Kasir: {order.cashier_name ?? "—"}
            </span>
            <span className="flex items-center gap-1.5">
              <ReceiptText size={12} /> {order.queue_date}
            </span>
          </div>
        </div>
      </div>

      <div className="no-print mt-4 flex flex-col gap-2 sm:flex-row">
        <Link
          href="/kasir"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-forest-700 text-[14px] font-bold text-cream shadow-soft transition hover:bg-forest-800"
        >
          Pesanan baru <ArrowRight size={16} />
        </Link>
        <PrintButton />
      </div>
      <p className="no-print mt-3 text-center text-[10.5px] text-muted">
        Struk tersimpan permanen. Transaksi yang sudah dibayar tidak dapat dihapus.
      </p>
    </div>
  );
}
