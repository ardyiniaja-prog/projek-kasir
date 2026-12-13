"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Banknote,
  Check,
  Landmark,
  Loader2,
  Lock,
  QrCode,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatIDR, formatNumber } from "@/lib/format";
import type { CartLine } from "./pos-types";
import type { PaymentMethod } from "@/lib/types";

const METHODS: { id: PaymentMethod; label: string; icon: typeof Banknote; hint: string }[] = [
  { id: "CASH", label: "Tunai", icon: Banknote, hint: "Hitung kembalian otomatis" },
  { id: "QRIS", label: "QRIS", icon: QrCode, hint: "Konfirmasi manual" },
  { id: "TRANSFER", label: "Transfer", icon: Landmark, hint: "Konfirmasi manual" },
];

export type PaymentPayload = {
  method: PaymentMethod;
  cashReceived: number | null;
  reference: string | null;
  confirmManual: boolean;
};

export function PaymentDialog({
  open,
  onClose,
  lines,
  total,
  orderNote,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  lines: CartLine[];
  total: number;
  orderNote: string;
  onConfirm: (payload: PaymentPayload) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [cash, setCash] = useState("");
  const [reference, setReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMethod("CASH");
    setCash(String(total));
    setReference("");
    setConfirmed(false);
    setError(null);
  }, [open, total]);

  const cashValue = Number(cash.replace(/\D/g, "") || 0);
  const change = cashValue - total;
  const valid = method === "CASH" ? cashValue >= total : confirmed;

  const itemCount = useMemo(() => lines.reduce((sum, line) => sum + line.qty, 0), [lines]);

  if (!open) return null;

  const submit = async () => {
    if (!valid || pending) return;
    setPending(true);
    setError(null);
    const result = await onConfirm({
      method,
      cashReceived: method === "CASH" ? cashValue : null,
      reference: reference.trim() || null,
      confirmManual: method !== "CASH" ? confirmed : false,
    });
    if (!result.ok) {
      setError(result.error ?? "Pembayaran gagal.");
      setPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-forest-950/55 backdrop-blur-sm" onClick={pending ? undefined : onClose} />
      <div className="relative z-10 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-cream shadow-2xl animate-rise sm:max-h-[92dvh] sm:max-w-[440px] sm:rounded-3xl">
        <div className="flex items-start justify-between border-b border-forest-900/[0.08] bg-white px-5 py-4">
          <div>
            <p className="label">Pembayaran</p>
            <p className="num mt-1 text-[26px] font-extrabold leading-none text-forest-950">{formatIDR(total)}</p>
            <p className="mt-1 text-[11.5px] text-muted">
              {itemCount} item · {lines.length} menu
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={pending}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-forest-900/5 hover:text-forest-900"
            aria-label="Tutup"
          >
            <X size={17} />
          </button>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">
          <p className="mb-2 text-[12px] font-semibold text-forest-900">Metode pembayaran</p>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((item) => {
              const Icon = item.icon;
              const active = method === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setMethod(item.id);
                    setError(null);
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 transition",
                    active
                      ? "border-forest-700 bg-forest-700 text-cream shadow-soft"
                      : "border-forest-900/10 bg-white text-forest-800 hover:border-forest-600/40"
                  )}
                >
                  <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
                  <span className="text-[12px] font-bold">{item.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[10.5px] text-muted">{METHODS.find((m) => m.id === method)?.hint}</p>

          {method === "CASH" ? (
            <div className="mt-4">
              <label className="mb-1.5 block text-[12px] font-semibold text-forest-900">Uang diterima</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-muted">Rp</span>
                <input
                  inputMode="numeric"
                  value={formatNumber(cashValue)}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, "").slice(0, 9);
                    setCash(digits);
                  }}
                  className="input num h-14 pl-11 text-[22px] font-extrabold tracking-tight"
                />
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCash(String(total))}
                  className="rounded-lg border border-forest-900/10 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-forest-800 transition hover:border-forest-600/40"
                >
                  Uang pas
                </button>
                {[20000, 50000, 100000].map((amount) => (
                  <button
                    key={amount}
                    onClick={() => setCash(String(amount))}
                    className="num rounded-lg border border-forest-900/10 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-forest-800 transition hover:border-forest-600/40"
                  >
                    {formatNumber(amount)}
                  </button>
                ))}
              </div>

              <div
                className={cn(
                  "mt-4 flex items-center justify-between rounded-xl px-3.5 py-3",
                  change >= 0 ? "bg-forest-50" : "bg-ember/[0.07]"
                )}
              >
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-forest-900">
                  <Wallet size={14} /> {change >= 0 ? "Kembalian" : "Kurang"}
                </span>
                <span
                  className={cn(
                    "num text-[17px] font-extrabold",
                    change >= 0 ? "text-forest-700" : "text-ember"
                  )}
                >
                  {formatIDR(Math.abs(change))}
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-forest-900/10 bg-white p-3.5">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gold/15 text-[#8a6a2f]">
                  <Lock size={12} />
                </span>
                <div>
                  <p className="text-[12px] font-bold text-forest-900">
                    {method === "QRIS" ? "QRIS toko" : "Transfer bank"}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                    Minta pelanggan menyelesaikan pembayaran, lalu centang konfirmasi di bawah. Sistem mencatat
                    pembayaran ini sebagai <span className="font-semibold text-forest-800">konfirmasi manual</span>,
                    bukan verifikasi otomatis payment gateway.
                  </p>
                </div>
              </div>

              <label className="mt-3 block">
                <span className="mb-1 block text-[11px] font-semibold text-forest-900">
                  {method === "QRIS" ? "ID transaksi QRIS (opsional)" : "Nomor referensi transfer (opsional)"}
                </span>
                <input
                  value={reference}
                  onChange={(event) => setReference(event.target.value.slice(0, 80))}
                  placeholder={method === "QRIS" ? "mis. QR-8842" : "mis. 4 digit terakhir"}
                  className="input h-10 text-[12.5px]"
                />
              </label>

              <button
                onClick={() => setConfirmed((value) => !value)}
                className={cn(
                  "mt-3 flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition",
                  confirmed ? "border-forest-600 bg-forest-50" : "border-forest-900/10 bg-cream"
                )}
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-md border transition",
                    confirmed ? "border-forest-700 bg-forest-700 text-cream" : "border-forest-900/25 bg-white"
                  )}
                >
                  {confirmed && <Check size={12} strokeWidth={3} />}
                </span>
                <span className="text-[12px] font-semibold text-forest-900">Pembayaran sudah saya terima</span>
              </button>
            </div>
          )}

          {orderNote && (
            <p className="mt-3 rounded-lg bg-sand/70 px-3 py-2 text-[11.5px] text-forest-800">
              <span className="font-semibold">Catatan pesanan:</span> {orderNote}
            </p>
          )}

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-ember/20 bg-ember/[0.06] px-3 py-2.5 text-[12px] font-medium text-ember">
              <TriangleAlert size={15} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}
        </div>

        <div className="border-t border-forest-900/[0.08] bg-white p-4">
          <button
            onClick={submit}
            disabled={!valid || pending}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest-700 text-[15px] font-bold text-cream shadow-soft transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:bg-forest-700/40"
          >
            {pending ? (
              <>
                <Loader2 size={17} className="animate-spin" /> Memproses…
              </>
            ) : (
              <>
                Selesaikan pembayaran <ArrowRight size={16} />
              </>
            )}
          </button>
          <p className="mt-2 text-center text-[10.5px] text-muted">
            Nomor antrean dibuat otomatis setelah pembayaran tersimpan.
          </p>
        </div>
      </div>
    </div>
  );
}
