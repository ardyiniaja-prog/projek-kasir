"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  BellRing,
  Check,
  Loader2,
  Megaphone,
  RotateCcw,
  Timer,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatIDR, formatTime, queueLabel } from "@/lib/format";
import { ORDER_STATUS, nextActions } from "@/lib/status";
import { useLive } from "@/lib/live";
import { updateOrderStatus } from "@/actions/orders";
import { resetQueue } from "@/actions/queue";
import { updateDisplaySound } from "@/actions/settings";
import { useToast } from "@/components/toast";
import { ConnectionBadge } from "@/components/connection-badge";
import { announceQueue, playChime, unlockAudio } from "@/lib/audio";
import type { Order, OrderStatus } from "@/lib/types";

export function QueueClient({
  initialOrders,
  counter,
  soundEnabled,
  announceVoice,
}: {
  initialOrders: Order[];
  counter: { date: string; lastNumber: number; nextNumber: number; totalOrders: number };
  soundEnabled: boolean;
  announceVoice: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [orders, setOrders] = useState(initialOrders);
  const [busy, setBusy] = useState<string | null>(null);
  const [nextNumber, setNextNumber] = useState(String(counter.nextNumber));
  const [sound, setSound] = useState(soundEnabled);
  const [voice, setVoice] = useState(announceVoice);
  const [savingSound, setSavingSound] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const status = useLive(() => router.refresh());

  const change = async (order: Order, next: OrderStatus) => {
    setBusy(order.id);
    const result = await updateOrderStatus(order.id, next);
    setBusy(null);
    if (!result.ok) return toast(result.error, "error");
    setOrders((prev) => prev.map((item) => (item.id === order.id ? { ...item, status: next } : item)));
    toast(`${queueLabel(order.queue_number)} → ${ORDER_STATUS[next].label}`, "success");
    router.refresh();
  };

  const saveNumber = async () => {
    const value = Number(nextNumber.replace(/\D/g, ""));
    if (!value || value < 1) return toast("Masukkan nomor yang valid.", "error");
    setResetting(true);
    const result = await resetQueue({ mode: "set_next", next: value });
    setResetting(false);
    if (!result.ok) return toast(result.error, "error");
    toast(`Nomor berikutnya diatur ke A-${String(value).padStart(3, "0")}.`, "success");
    router.refresh();
  };

  const resetToZero = async () => {
    setResetting(true);
    const result = await resetQueue({ mode: "reset" });
    setResetting(false);
    setConfirmReset(false);
    if (!result.ok) return toast(result.error, "error");
    toast("Nomor antrean hari ini direset.", "success");
    router.refresh();
  };

  const toggleSound = async (nextSound: boolean, nextVoice: boolean) => {
    setSound(nextSound);
    setVoice(nextVoice);
    setSavingSound(true);
    const result = await updateDisplaySound(nextSound, nextVoice);
    setSavingSound(false);
    if (!result.ok) {
      setSound(soundEnabled);
      setVoice(announceVoice);
      return toast("Gagal menyimpan pengaturan suara.", "error");
    }
    toast("Pengaturan suara display disimpan.", "success");
    router.refresh();
  };

  const testSound = async () => {
    const ok = await unlockAudio();
    if (!ok) return toast("Browser memblokir audio. Klik sekali di halaman lalu coba lagi.", "error");
    playChime();
    if (voice) window.setTimeout(() => announceQueue(counter.nextNumber), 700);
    toast("Suara notifikasi diuji.", "info");
  };

  const active = orders.filter((order) => ["WAITING", "CALLED", "PROCESSING"].includes(order.status));
  const waiting = orders.filter((order) => order.status === "WAITING");

  return (
    <div className="min-h-[calc(100dvh-56px)] px-4 py-5 lg:min-h-dvh lg:px-7 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="label">Operasional</p>
            <ConnectionBadge status={status} />
          </div>
          <h1 className="mt-1 text-[22px] font-extrabold tracking-tight text-forest-950">Antrean hari ini</h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Nomor berjalan otomatis dan mengikuti tanggal operasional. Reset tersedia di panel kanan.
          </p>
        </div>
        <Link
          href="/display"
          target="_blank"
          className="flex h-10 items-center gap-2 rounded-xl border border-forest-900/10 bg-white px-3.5 text-[12px] font-semibold text-forest-800 transition hover:border-forest-600/40"
        >
          <Megaphone size={15} /> Lihat layar <ArrowUpRight size={13} />
        </Link>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <Stat label="Nomor terakhir" value={counter.lastNumber ? queueLabel(counter.lastNumber) : "—"} hint="Hari ini" />
        <Stat label="Berikutnya" value={queueLabel(counter.nextNumber)} hint="Otomatis saat transaksi" accent />
        <Stat label="Antrean aktif" value={String(active.length)} hint={`${waiting.length} menunggu`} />
        <Stat label="Total transaksi" value={String(counter.totalOrders)} hint="Tanggal operasional" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="overflow-hidden rounded-2xl border border-forest-900/[0.08] bg-white shadow-soft">
          <div className="flex items-center justify-between border-b border-forest-900/[0.06] px-4 py-3">
            <div>
              <h2 className="text-[13px] font-extrabold text-forest-950">Daftar antrean</h2>
              <p className="text-[10.5px] text-muted">Urut dari nomor terbaru</p>
            </div>
            <span className="flex items-center gap-1.5 text-[10px] text-muted">
              <Users size={12} /> {orders.length} pesanan
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <p className="text-[12.5px] font-bold text-forest-900">Belum ada antrean hari ini</p>
              <p className="mt-1 text-[11px] text-muted">Buat transaksi pertama di halaman kasir.</p>
            </div>
          ) : (
            <div className="max-h-[62vh] divide-y divide-forest-900/[0.05] overflow-y-auto scrollbar-thin">
              {orders.map((order) => (
                <div key={order.id} className="flex items-center gap-3 px-3 py-2.5">
                  <div
                    className={cn(
                      "grid h-11 w-[68px] shrink-0 place-items-center rounded-lg",
                      order.status === "CALLED"
                        ? "bg-gold text-forest-950"
                        : order.status === "WAITING"
                          ? "bg-sand text-forest-900"
                          : order.status === "COMPLETED"
                            ? "bg-forest-100 text-forest-700"
                            : "bg-forest-700 text-cream"
                    )}
                  >
                    <span className="num text-[15px] font-extrabold tracking-tight">{queueLabel(order.queue_number)}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-bold", ORDER_STATUS[order.status].badge)}>
                        {ORDER_STATUS[order.status].label}
                      </span>
                      <span className="text-[10px] text-muted">{formatTime(order.created_at)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-forest-800">
                      {order.item_count} item · {formatIDR(order.total)}
                      {order.note ? ` · ${order.note}` : ""}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {busy === order.id ? (
                      <Loader2 size={14} className="animate-spin text-muted" />
                    ) : (
                      nextActions(order.status).map((action) => (
                        <button
                          key={action.status}
                          onClick={() => change(order, action.status)}
                          className={cn(
                            "flex h-7 items-center gap-1 rounded-md px-2 text-[10px] font-bold transition",
                            action.status === "CALLED"
                              ? "bg-gold text-forest-950 hover:bg-gold/90"
                              : action.status === "COMPLETED"
                                ? "bg-forest-700 text-cream hover:bg-forest-800"
                                : "bg-sand text-forest-800 hover:bg-beige"
                          )}
                        >
                          {action.status === "CALLED" ? <BellRing size={10} /> : action.status === "COMPLETED" ? <Check size={10} /> : <Timer size={10} />}
                          {action.label}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[13px] font-extrabold text-forest-950">Nomor antrean</h2>
                <p className="text-[10.5px] text-muted">Atur nomor berikutnya</p>
              </div>
              <RotateCcw size={15} className="text-muted/50" />
            </div>

            <div className="mt-3 flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-muted">A-</span>
                <input
                  inputMode="numeric"
                  value={nextNumber}
                  onChange={(event) => setNextNumber(event.target.value.replace(/\D/g, "").slice(0, 4))}
                  className="input num h-10 pl-8 text-[13px] font-bold"
                />
              </div>
              <button
                onClick={saveNumber}
                disabled={resetting}
                className="h-10 rounded-xl bg-forest-700 px-3.5 text-[11.5px] font-bold text-cream transition hover:bg-forest-800 disabled:opacity-60"
              >
                {resetting ? <Loader2 size={13} className="animate-spin" /> : "Simpan"}
              </button>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
              Nomor harus lebih besar dari nomor terakhir ({counter.lastNumber ? queueLabel(counter.lastNumber) : "belum ada"}). Nomor
              yang sudah dipakai tidak akan terulang.
            </p>

            <div className="mt-3 border-t border-forest-900/[0.06] pt-3">
              {confirmReset ? (
                <div className="rounded-lg bg-ember/[0.06] p-2.5">
                  <p className="text-[10.5px] font-semibold text-ember">Reset hanya bisa jika belum ada transaksi hari ini.</p>
                  <div className="mt-2 flex gap-1.5">
                    <button onClick={() => setConfirmReset(false)} className="h-8 flex-1 rounded-md border border-forest-900/15 text-[10.5px] font-semibold">
                      Batal
                    </button>
                    <button onClick={resetToZero} className="h-8 flex-1 rounded-md bg-ember text-[10.5px] font-bold text-white">
                      Ya, reset
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmReset(true)}
                  disabled={counter.lastNumber > 0}
                  className="text-[10.5px] font-semibold text-ember/80 transition hover:text-ember disabled:cursor-not-allowed disabled:text-muted/50"
                >
                  Reset nomor ke nol (hari baru)
                </button>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[13px] font-extrabold text-forest-950">Suara display</h2>
                <p className="text-[10.5px] text-muted">Notifikasi saat nomor dipanggil</p>
              </div>
              {savingSound ? (
                <Loader2 size={14} className="animate-spin text-muted" />
              ) : sound ? (
                <Volume2 size={16} className="text-forest-700" />
              ) : (
                <VolumeX size={16} className="text-muted" />
              )}
            </div>

            <div className="mt-3 space-y-2.5">
              <SwitchRow
                label="Nada notifikasi"
                hint="Denting saat nomor dipanggil"
                checked={sound}
                onChange={(value) => toggleSound(value, voice)}
              />
              <SwitchRow
                label="Pengumuman suara"
                hint="Membacakan nomor dengan Bahasa Indonesia"
                checked={voice}
                onChange={(value) => toggleSound(sound, value)}
              />
            </div>

            <button
              onClick={testSound}
              className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-forest-900/10 text-[11px] font-semibold text-forest-800 transition hover:bg-forest-50"
            >
              <Volume2 size={13} /> Uji suara
            </button>
            <p className="mt-2 text-[9.5px] leading-relaxed text-muted/80">
              Browser memblokir audio sebelum ada interaksi. Di perangkat display, klik sekali tombol “Aktifkan suara” pada layar.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, hint, accent = false }: { label: string; value: string; hint: string; accent?: boolean }) {
  return (
    <div className={cn("rounded-2xl border p-3.5", accent ? "border-forest-800 bg-forest-800 text-cream" : "border-forest-900/[0.08] bg-white")}>
      <p className={cn("text-[9.5px] font-bold uppercase tracking-[0.14em]", accent ? "text-cream/50" : "text-muted")}>{label}</p>
      <p className={cn("num mt-1.5 text-[20px] font-extrabold leading-none tracking-tight", accent ? "text-cream" : "text-forest-950")}>{value}</p>
      <p className={cn("mt-1 text-[9.5px]", accent ? "text-cream/40" : "text-muted/70")}>{hint}</p>
    </div>
  );
}

function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-[11.5px] font-semibold text-forest-900">{label}</p>
        <p className="text-[9.5px] text-muted">{hint}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={cn("h-6 w-10 shrink-0 rounded-full p-0.5 transition", checked ? "bg-forest-700" : "bg-forest-900/15")}
        aria-pressed={checked}
        aria-label={label}
      >
        <span className={cn("block h-5 w-5 rounded-full bg-white shadow-sm transition", checked ? "translate-x-4" : "translate-x-0")} />
      </button>
    </div>
  );
}
