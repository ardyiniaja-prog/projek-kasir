"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Expand,
  Soup,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatTime, queueLabel, TZ } from "@/lib/format";
import { useLive } from "@/lib/live";
import type { QueueSnapshot } from "@/lib/types";
import { ConnectionBadge } from "@/components/connection-badge";
import { announceQueue, playChime, unlockAudio } from "@/lib/audio";

export function DisplayScreen({ initial }: { initial: QueueSnapshot }) {
  const [data, setData] = useState<QueueSnapshot>(initial);
  const [audioReady, setAudioReady] = useState(false);
  const rowPositions = useRef<Map<string, number>>(new Map());

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/display/queue", { cache: "no-store" });
      if (!response.ok) return;
      const next = (await response.json()) as QueueSnapshot;
      if (next && !("error" in next)) setData(next);
    } catch {
      /* koneksi terputus: biarkan status realtime yang menampilkan */
    }
  }, []);

  const status = useLive(refresh);

  useEffect(() => {
    const timer = setInterval(refresh, 30_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const lastAnnounced = useRef<string | null>(
    initial.called ? `${initial.called.id}:${initial.called.called_at}` : null
  );

  useEffect(() => {
    const called = data.called;
    if (!called) return;
    const key = `${called.id}:${called.called_at}`;
    if (lastAnnounced.current === key) return;
    lastAnnounced.current = key;

    if (!data.soundEnabled || !audioReady) return;
    if (called.status !== "CALLED") return;

    playChime();
    if (data.announceVoice) {
      window.setTimeout(() => announceQueue(called.queue_number), 850);
    }
  }, [data.called, data.soundEnabled, data.announceVoice, audioReady]);

  // FLIP: existing rows glide up when a new queue number arrives.
  useLayoutEffect(() => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-queue-row]"));
    const seen = new Set<string>();
    rows.forEach((row) => {
      const key = row.dataset.queueRow;
      if (!key) return;
      seen.add(key);
      const top = row.getBoundingClientRect().top;
      const previous = rowPositions.current.get(key);
      if (previous !== undefined) {
        const delta = previous - top;
        if (Math.abs(delta) > 1) {
          row.animate(
            [{ transform: `translateY(${delta}px)` }, { transform: "translateY(0px)" }],
            { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      }
      rowPositions.current.set(key, top);
    });
    for (const key of rowPositions.current.keys()) {
      if (!seen.has(key)) rowPositions.current.delete(key);
    }
  }, [data.waiting]);

  const enableSound = async () => {
    const ok = await unlockAudio();
    setAudioReady(ok);
    if (ok) playChime();
  };

  const called = data.called;
  const waiting = data.waiting.slice(0, 5);
  const upcoming = !called && waiting.length > 0 ? waiting[0].queue_number : null;
  const headline = called ? queueLabel(called.queue_number) : upcoming ? queueLabel(upcoming) : "A—";
  const kicker = called
    ? called.status === "CALLED"
      ? "Sedang dipanggil"
      : called.status === "PROCESSING"
        ? "Sedang disiapkan"
        : "Selesai"
    : upcoming
      ? "Nomor berikutnya"
      : "Antrean";
  const subtitle = called
    ? called.status === "CALLED"
      ? "Silakan menuju meja kasir"
      : called.status === "PROCESSING"
        ? "Mohon tunggu di area tunggu"
        : "Terima kasih, pesanan telah diserahkan"
    : upcoming
      ? "Mohon bersiap, nomor segera dipanggil"
      : "Belum ada antrean menunggu";

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-forest-950 text-cream">
      <div className="absolute inset-x-0 top-0 z-30 h-[3px] bg-gradient-to-r from-gold/10 via-gold to-gold/10" />

      <div className="grid h-full grid-cols-1 md:grid-cols-[45%_55%]">
        {/* ================= KIRI : ANTREAN ================= */}
        <section className="relative flex h-full min-h-0 flex-col border-r border-cream/[0.07] px-[clamp(20px,2.6vw,44px)] pb-[clamp(16px,2.2vh,30px)] pt-[clamp(18px,3vh,40px)]">
          <div className="pointer-events-none absolute -left-24 top-1/3 h-[40vh] w-[40vh] rounded-full bg-forest-600/20 blur-[100px]" />

          <header className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-[clamp(10px,1vw,16px)]">
              {data.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={data.logoUrl}
                  alt=""
                  className="h-[clamp(38px,3.4vw,56px)] w-[clamp(38px,3.4vw,56px)] rounded-2xl object-cover ring-1 ring-cream/15"
                />
              ) : (
                <span className="grid h-[clamp(38px,3.4vw,56px)] w-[clamp(38px,3.4vw,56px)] place-items-center rounded-2xl bg-cream/[0.08] text-gold ring-1 ring-cream/10">
                  <Soup size={26} strokeWidth={1.6} />
                </span>
              )}
              <div>
                <h1 className="text-[clamp(17px,1.55vw,28px)] font-extrabold leading-tight tracking-tight">
                  {data.storeName}
                </h1>
                <p className="mt-0.5 text-[clamp(8px,0.66vw,11px)] font-semibold uppercase tracking-[0.3em] text-cream/35">
                  Mie Ayam · Antrean Digital
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <ConnectionBadge status={status} tone="dark" />
            </div>
          </header>

          <div className="relative mt-[clamp(14px,2.6vh,32px)] flex min-h-0 flex-1 flex-col">
            <div
              className={cn(
                "relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[clamp(16px,1.5vw,26px)] border px-[clamp(18px,2vw,38px)] py-[clamp(16px,2.3vh,32px)] transition-colors duration-500",
                called
                  ? "border-gold/60 bg-[linear-gradient(135deg,#16412e_0%,#0d2a1d_55%,#091d14_100%)] shadow-[0_0_120px_-45px_rgba(201,160,90,0.75)]"
                  : "border-cream/10 bg-cream/[0.04]"
              )}
            >
              <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
              {called && (
                <span className="pointer-events-none absolute inset-y-8 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-transparent via-gold/80 to-transparent" />
              )}

              <div className="relative flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  {called?.status === "CALLED" && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />
                  )}
                  <span className={cn("relative inline-flex h-2 w-2 rounded-full", called ? "bg-gold" : "bg-cream/25")} />
                </span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[clamp(8px,0.72vw,12px)] font-bold uppercase tracking-[0.28em]",
                    called ? "bg-gold/15 text-gold" : "text-cream/45"
                  )}
                >
                  {kicker}
                </span>
              </div>

              <div
                key={called?.id ?? "empty"}
                className={cn("relative my-auto py-[clamp(4px,1.4vh,18px)]", called && "called-flash")}
              >
                <p
                  className={cn(
                    "num font-extrabold leading-[0.85] tracking-[-0.04em]",
                    "text-[clamp(72px,11.6vw,206px)]",
                    called
                      ? "text-cream drop-shadow-[0_0_60px_rgba(201,160,90,0.28)]"
                      : upcoming
                        ? "text-cream/55"
                        : "text-cream/20"
                  )}
                >
                  {headline}
                </p>
              </div>

              <div className="relative mt-[clamp(6px,1vh,14px)] flex items-center justify-between gap-3">
                <p className={cn("font-medium", called ? "text-[clamp(12px,1vw,17px)] text-cream/80" : "text-[clamp(11px,0.92vw,16px)] text-cream/60")}>
                  {subtitle}
                </p>
                {(called || upcoming) && (
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-[clamp(8px,0.62vw,11px)] font-semibold uppercase tracking-[0.18em]",
                      called?.status === "CALLED" ? "bg-gold text-forest-950" : "bg-cream/[0.07] text-cream/45"
                    )}
                  >
                    {called
                      ? called.status === "CALLED"
                        ? "Dipanggil"
                        : called.status === "PROCESSING"
                          ? "Diproses"
                          : "Selesai"
                      : "Menunggu"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="relative mt-[clamp(12px,2.4vh,28px)] flex shrink-0 flex-col justify-end">
            <div className="mb-[clamp(6px,1.1vh,12px)] flex shrink-0 items-center justify-between">
              <span className="text-[clamp(8px,0.7vw,11px)] font-bold uppercase tracking-[0.3em] text-cream/30">
                Antrean menunggu
              </span>
              <span className="text-[clamp(8px,0.66vw,11px)] font-medium text-cream/25">
                {data.waiting.length} antrean menunggu
              </span>
            </div>

            <div className="flex flex-col justify-end gap-[clamp(5px,0.9vh,10px)] overflow-hidden">
              {waiting.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-cream/10 px-4 py-[1.4vh] text-cream/25">
                  <Clock3 size={14} />
                  <span className="text-[clamp(10px,0.85vw,13px)]">Antrean berikutnya akan tampil di sini</span>
                </div>
              ) : (
                waiting.map((entry) => (
                  <div
                    key={entry.id}
                    data-queue-row={entry.id}
                    className="queue-enter flex items-center justify-between rounded-[clamp(10px,0.8vw,14px)] bg-cream/[0.045] px-[clamp(12px,1.1vw,20px)] py-[clamp(8px,1.05vh,14px)] ring-1 ring-cream/[0.05]"
                  >
                    <div className="flex items-baseline gap-[clamp(8px,0.9vw,16px)]">
                      <span className="num text-[clamp(19px,2vw,34px)] font-extrabold tracking-tight text-cream/90">
                        {queueLabel(entry.queue_number)}
                      </span>
                      <span className="text-[clamp(7px,0.58vw,10px)] font-semibold uppercase tracking-[0.22em] text-cream/30">
                        Menunggu
                      </span>
                    </div>
                    <span className="num text-[clamp(8px,0.66vw,11px)] font-medium text-cream/25">
                      {formatTime(entry.created_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <footer className="relative mt-[clamp(10px,1.8vh,20px)] border-t border-cream/[0.07] pt-[clamp(8px,1.4vh,16px)]">
            <p className="max-w-[92%] text-[clamp(9px,0.8vw,13px)] leading-snug text-cream/40">
              {data.displayMessage}
            </p>
          </footer>
        </section>

        {/* ================= KANAN : CINEMATIC ================= */}
        <section className="relative hidden h-full overflow-hidden md:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.heroImageUrl}
            alt="Mie ayam"
            className="absolute inset-0 h-full w-full object-cover animate-kenburns"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/25 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-transparent to-forest-950/35" />
          <div className="absolute inset-0 grain opacity-20" />

          <div className="absolute right-[clamp(20px,2.6vw,46px)] top-[clamp(18px,3vh,40px)] text-right">
            <Clock />
          </div>

          <div className="absolute bottom-[clamp(18px,3.2vh,44px)] right-[clamp(20px,2.6vw,46px)] max-w-[70%] text-right">
            <p className="text-[clamp(8px,0.66vw,11px)] font-bold uppercase tracking-[0.34em] text-gold/80">
              Dimasak segar
            </p>
            <p className="mt-2 text-[clamp(16px,1.5vw,26px)] font-extrabold leading-tight text-cream">
              Kaldu asli, mie kenyal,
              <br />
              topping melimpah.
            </p>
          </div>

          <div className="absolute bottom-[clamp(18px,3.2vh,44px)] left-[clamp(18px,2vw,34px)] flex items-center gap-2">
            <button
              onClick={() => setAudioReady((value) => !value)}
              disabled={!data.soundEnabled}
              className={cn(
                "flex items-center gap-2 rounded-full px-3.5 py-2 text-[clamp(9px,0.7vw,12px)] font-semibold backdrop-blur-md transition",
                audioReady
                  ? "bg-cream/15 text-cream ring-1 ring-cream/20 hover:bg-cream/20"
                  : "bg-gold text-forest-950 hover:bg-gold/90",
                !data.soundEnabled && "cursor-not-allowed opacity-40"
              )}
            >
              {audioReady ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {!data.soundEnabled ? "Suara nonaktif" : audioReady ? "Suara aktif" : "Aktifkan suara"}
            </button>

            <button
              onClick={() => {
                if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
                else document.exitFullscreen?.();
              }}
              className="grid h-9 w-9 place-items-center rounded-full bg-cream/10 text-cream/70 ring-1 ring-cream/15 backdrop-blur-md transition hover:bg-cream/15"
              aria-label="Layar penuh"
            >
              <Expand size={14} />
            </button>
          </div>
        </section>
      </div>

      {!audioReady && data.soundEnabled && (
        <button
          onClick={enableSound}
          className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12px] font-bold text-forest-950 shadow-lift transition hover:bg-gold/90 md:hidden"
        >
          <Volume2 size={14} /> Aktifkan suara panggilan
        </button>
      )}

    </main>
  );
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const time = now
    ? new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: TZ,
      }).format(now)
    : "--:--:--";

  const date = now
    ? new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: TZ,
      }).format(now)
    : "";

  const [clock, seconds] = time.split(":");

  return (
    <div className="text-right drop-shadow-[0_2px_20px_rgba(0,0,0,0.55)]">
      <div className="num flex items-baseline justify-end gap-1 text-cream">
        <span className="text-[clamp(28px,3.4vw,58px)] font-extrabold leading-none tracking-tight">{clock}</span>
        <span className="text-[clamp(12px,1.1vw,20px)] font-bold text-cream/50">:{seconds}</span>
      </div>
      <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[clamp(8px,0.7vw,12px)] font-medium text-cream/55">
        <CalendarDays size={11} />
        {date}
      </div>
    </div>
  );
}
