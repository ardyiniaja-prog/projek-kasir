import type { OrderStatus, PaymentMethod } from "./types";

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; badge: string; dot: string; description: string }
> = {
  WAITING: {
    label: "Menunggu",
    badge: "bg-sand text-forest-800 ring-1 ring-forest-900/10",
    dot: "bg-gold",
    description: "Belum dipanggil",
  },
  CALLED: {
    label: "Dipanggil",
    badge: "bg-gold/20 text-[#7A5A22] ring-1 ring-gold/40",
    dot: "bg-gold",
    description: "Nomor sedang dipanggil",
  },
  PROCESSING: {
    label: "Diproses",
    badge: "bg-forest-100 text-forest-700 ring-1 ring-forest-600/15",
    dot: "bg-forest-500",
    description: "Sedang disiapkan",
  },
  COMPLETED: {
    label: "Selesai",
    badge: "bg-forest-700 text-cream",
    dot: "bg-forest-400",
    description: "Pesanan telah diserahkan",
  },
  CANCELLED: {
    label: "Dibatalkan",
    badge: "bg-ember/10 text-ember ring-1 ring-ember/20",
    dot: "bg-ember",
    description: "Transaksi dibatalkan",
  },
};

export const PAYMENT_METHOD: Record<PaymentMethod, { label: string; hint: string }> = {
  CASH: { label: "Tunai", hint: "Uang diterima di kasir" },
  QRIS: { label: "QRIS", hint: "Konfirmasi manual setelah dana masuk" },
  TRANSFER: { label: "Transfer", hint: "Konfirmasi manual setelah dana masuk" },
};

export const ACTIVE_STATUSES: OrderStatus[] = ["WAITING", "CALLED", "PROCESSING"];

export function statusBadge(status: OrderStatus) {
  return ORDER_STATUS[status].badge;
}

export function nextActions(status: OrderStatus) {
  switch (status) {
    case "WAITING":
      return [
        { status: "CALLED" as const, label: "Panggil" },
        { status: "PROCESSING" as const, label: "Proses" },
      ];
    case "CALLED":
      return [
        { status: "PROCESSING" as const, label: "Proses" },
        { status: "COMPLETED" as const, label: "Selesai" },
      ];
    case "PROCESSING":
      return [{ status: "COMPLETED" as const, label: "Selesai" }];
    default:
      return [];
  }
}
