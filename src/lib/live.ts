"use client";

import { useEffect, useRef, useState } from "react";

export type LiveStatus = "connecting" | "live" | "reconnecting";

/**
 * Satu sumber perubahan untuk kasir & display.
 * - Jika NEXT_PUBLIC_SUPABASE_URL diisi: Supabase Realtime (postgres_changes).
 * - Jika tidak: Server-Sent Events dari /api/events (Postgres LISTEN/NOTIFY).
 * Keduanya memicu resync data dari server, sehingga tidak ada state basi.
 */
export function useLive(onChange: () => void): LiveStatus {
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const callback = useRef(onChange);
  callback.current = onChange;

  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    let disposed = false;

    if (supabaseUrl && supabaseKey) {
      let client: { removeAllChannels: () => void } | null = null;
      let channel: { unsubscribe: () => void } | null = null;

      (async () => {
        const { createClient } = await import("@supabase/supabase-js");
        if (disposed) return;
        const supabase = createClient(supabaseUrl, supabaseKey);
        client = supabase;
        channel = supabase
          .channel("pos-live")
          // queue_board hanya berisi nomor & status — aman dibaca anon dan
          // tetap memberi sinyal setiap ada pesanan/antrean baru.
          .on("postgres_changes", { event: "*", schema: "public", table: "queue_board" }, () => callback.current())
          .subscribe((state: string) => {
            if (disposed) return;
            if (state === "SUBSCRIBED") setStatus("live");
            else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") setStatus("reconnecting");
            else setStatus("connecting");
          });
        callback.current();
      })();

      const onOffline = () => setStatus("reconnecting");
      const onOnline = () => {
        setStatus("connecting");
        callback.current();
      };
      window.addEventListener("offline", onOffline);
      window.addEventListener("online", onOnline);

      return () => {
        disposed = true;
        window.removeEventListener("offline", onOffline);
        window.removeEventListener("online", onOnline);
        channel?.unsubscribe();
        client?.removeAllChannels();
      };
    }

    let source: EventSource | null = null;
    const connect = () => {
      source?.close();
      source = new EventSource("/api/events");
      source.onopen = () => {
        setStatus("live");
        callback.current();
      };
      source.onerror = () => setStatus("reconnecting");
      source.addEventListener("change", () => callback.current());
    };

    const onOffline = () => setStatus("reconnecting");
    const onOnline = () => {
      setStatus("connecting");
      callback.current();
      connect();
    };

    connect();
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    return () => {
      disposed = true;
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      source?.close();
    };
  }, []);

  return status;
}
