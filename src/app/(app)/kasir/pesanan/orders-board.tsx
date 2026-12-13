"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Check,
  ChevronRight,
  ClipboardList,
  Loader2,
  Megaphone,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatIDR, formatTime, queueLabel, timeAgo } from "@/lib/format";
import { ORDER_STATUS, nextActions } from "@/lib/status";
import { useLive } from "@/lib/live";
import { updateOrderStatus } from "@/actions/orders";
import { useToast } from "@/components/toast";
import { ConnectionBadge } from "@/components/connection-badge";
import type { Order, OrderStatus } from "@/lib/types";

const COLUMNS: { status: OrderStatus; title: string; accent: string; hint: string }[] = [
  { status: "WAITING", title: "Menunggu", accent: "bg-gold", hint: "Belum dipanggil" },
  { status: "CALLED", title: "Dipanggil", accent: "bg-[#B9873F]", hint: "Sedang dipanggil" },
  { status: "PROCESSING", title: "Diproses", accent: "bg-forest-500", hint: "Sedang disiapkan" },
  { status: "COMPLETED", title: "Selesai", accent: "bg-forest-300", hint: "Sudah diserahkan" },
];

export function OrdersBoard({
  initialActive,
  initialCompleted,
  stats,
}: {
  initialActive: Order[];
  initialCompleted: Order[];
  stats: { waiting: number; called: number; done: number };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const status = useLive(() => router.refresh());

  const orders = [...initialActive, ...initialCompleted];
  const byStatus = (value: OrderStatus) => orders.filter((order) => order.status === value);

  const change = (order: Order, next: OrderStatus) => {
    setBusyId(order.id);
    startTransition(async () => {
      const result = await updateOrderStatus(order.id, next);
      setBusyId(null);
      if (!result.ok) {
        toast(result.error, "error");
        return;
      }
      toast(
        next === "CALLED"
          ? `${queueLabel(order.queue_number)} dipanggil ke layar antrean.`
          : next === "COMPLETED"
            ? `${queueLabel(order.queue_number)} selesai.`
            : next === "CANCELLED"
              ? `${queueLabel(order.queue_number)} dibatalkan.`
              : `${queueLabel(order.queue_number)} mulai diproses.`,
        next === "CANCELLED" ? "info" : "success"
      );
      router.refresh();
    });
  };

  const callNext = () => {
    const next = byStatus("WAITING")[0];
    if (!next) {
      toast("Tidak ada antrean yang menunggu.", "info");
      return;
    }
    change(next, "CALLED");
  };

  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col lg:min-h-dvh">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-forest-900/[0.08] px-4 py-4 lg:px-7 lg:py-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[19px] font-extrabold tracking-tight text-forest-950">Papan pesanan</h1>
            <ConnectionBadge status={status} />
          </div>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Pantau dan ubah status pesanan. Layar antrean mengikuti perubahan secara otomatis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-3 rounded-xl border border-forest-900/[0.08] bg-white px-3 py-1.5 sm:flex">
            <MiniStat label="Menunggu" value={stats.waiting} />
            <span className="h-6 w-px bg-forest-900/10" />
            <MiniStat label="Dipanggil" value={stats.called} />
            <span className="h-6 w-px bg-forest-900/10" />
            <MiniStat label="Selesai" value={stats.done} />
          </div>
          <button
            onClick={callNext}
            disabled={pending || stats.waiting === 0}
            className="flex h-10 items-center gap-2 rounded-xl bg-forest-700 px-3.5 text-[12.5px] font-bold text-cream shadow-soft transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Megaphone size={15} /> Panggil berikutnya
          </button>
        </div>
      </header>

      <div className="scrollbar-thin flex-1 overflow-x-auto px-4 py-4 lg:px-7">
        <div className="grid h-full min-w-[960px] grid-cols-4 gap-3 xl:gap-4">
          {COLUMNS.map((column) => {
            const items = byStatus(column.status);
            return (
              <section key={column.status} className="flex min-h-[60vh] flex-col">
                <div className="mb-2.5 flex items-center justify-between px-0.5">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-1.5 w-1.5 rounded-full", column.accent)} />
                    <h2 className="text-[12.5px] font-extrabold text-forest-950">{column.title}</h2>
                    <span className="num rounded-full bg-forest-900/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-forest-700">
                      {items.length}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted/70">{column.hint}</span>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 rounded-2xl bg-forest-900/[0.025] p-2">
                  {items.length === 0 ? (
                    <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-forest-900/10 py-10 text-center">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-muted/40">
                        <ClipboardList size={16} />
                      </span>
                      <p className="mt-2 text-[10.5px] text-muted/60">Belum ada pesanan</p>
                    </div>
                  ) : (
                    items.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        busy={busyId === order.id}
                        onAction={change}
                        onCancel={() => setCancelTarget(order)}
                      />
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {cancelTarget && (
        <div className="fixed inset-0 z-[70] grid place-items-center px-4">
          <div className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm" onClick={() => setCancelTarget(null)} />
          <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-5 shadow-lift animate-rise">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ember/10 text-ember">
                <Trash2 size={17} />
              </span>
              <div>
                <h3 className="text-[14px] font-extrabold text-forest-950">Batalkan {queueLabel(cancelTarget.queue_number)}?</h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  Pesanan akan ditandai dibatalkan dan pembayaran dicatat sebagai refund. Nomor antrean tidak
                  digunakan ulang.
                </p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setCancelTarget(null)}
                className="h-10 flex-1 rounded-xl border border-forest-900/15 text-[12.5px] font-semibold text-forest-800"
              >
                Kembali
              </button>
              <button
                onClick={() => {
                  const target = cancelTarget;
                  setCancelTarget(null);
                  change(target, "CANCELLED");
                }}
                className="h-10 flex-1 rounded-xl bg-ember text-[12.5px] font-bold text-white"
              >
                Ya, batalkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="num text-[13px] font-extrabold leading-tight text-forest-800">{value}</p>
    </div>
  );
}

function OrderCard({
  order,
  busy,
  onAction,
  onCancel,
}: {
  order: Order;
  busy: boolean;
  onAction: (order: Order, status: OrderStatus) => void;
  onCancel: () => void;
}) {
  const actions = nextActions(order.status);
  const done = order.status === "COMPLETED";

  return (
    <article
      className={cn(
        "group rounded-xl bg-white p-3 ring-1 ring-forest-900/[0.06] transition hover:ring-forest-600/25",
        busy && "opacity-60",
        order.status === "CALLED" && "ring-gold/40 shadow-[0_8px_24px_-18px_rgba(201,160,90,0.9)]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={cn("num font-extrabold leading-none tracking-tight text-forest-950", done ? "text-[22px]" : "text-[26px]")}>
            {queueLabel(order.queue_number)}
          </p>
          <p className="mt-1 text-[9.5px] font-medium text-muted">{order.order_no}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", ORDER_STATUS[order.status].badge)}>
            {ORDER_STATUS[order.status].label}
          </span>
          <span className="flex items-center gap-1 text-[9px] text-muted/80">
            <Timer size={9} /> {timeAgo(order.created_at)}
          </span>
        </div>
      </div>

      <div className="mt-2.5 space-y-1 border-t border-dashed border-forest-900/10 pt-2">
        {order.items?.slice(0, 4).map((item) => (
          <div key={item.id} className="flex items-baseline justify-between gap-2 text-[10.5px]">
            <span className="min-w-0 truncate text-forest-800">
              <span className="num mr-1 font-bold text-forest-600">{item.quantity}×</span>
              {item.product_name}
            </span>
            {item.note && <span className="shrink-0 text-[9px] italic text-[#9a7a37]">{item.note}</span>}
          </div>
        ))}
        {(order.items?.length ?? 0) > 4 && (
          <p className="text-[9.5px] text-muted">+{order.items!.length - 4} menu lain</p>
        )}
        {order.note && (
          <p className="rounded-md bg-gold/10 px-1.5 py-1 text-[9.5px] leading-snug text-[#7A5A22]">
            {order.note}
          </p>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <span className="text-[9.5px] text-muted">
          {order.item_count} item · {formatTime(order.created_at)}
        </span>
        <span className="num text-[11.5px] font-extrabold text-forest-900">{formatIDR(order.total)}</span>
      </div>

      {!done && (
        <div className="mt-2 flex items-center gap-1.5 border-t border-forest-900/[0.06] pt-2">
          {actions.map((action) => (
            <button
              key={action.status}
              disabled={busy}
              onClick={() => onAction(order, action.status)}
              className={cn(
                "flex h-7 flex-1 items-center justify-center gap-1 rounded-md text-[10.5px] font-bold transition",
                action.status === "CALLED"
                  ? "bg-gold text-forest-950 hover:bg-gold/90"
                  : action.status === "COMPLETED"
                    ? "bg-forest-700 text-cream hover:bg-forest-800"
                    : "bg-sand text-forest-800 hover:bg-beige"
              )}
            >
              {busy ? (
                <Loader2 size={11} className="animate-spin" />
              ) : action.status === "CALLED" ? (
                <BellRing size={11} />
              ) : action.status === "COMPLETED" ? (
                <Check size={11} />
              ) : (
                <ChevronRight size={11} />
              )}
              {action.label}
            </button>
          ))}
          {order.status !== "CANCELLED" && (
            <button
              disabled={busy}
              onClick={onCancel}
              className="grid h-7 w-7 place-items-center rounded-md text-muted/60 transition hover:bg-ember/10 hover:text-ember"
              aria-label="Batalkan pesanan"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
