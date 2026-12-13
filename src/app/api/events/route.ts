import { Client } from "pg";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const fetchCache = "force-no-store";

/**
 * Server-Sent Events untuk mode tanpa Supabase Realtime (lokal / 1 server).
 * Sumber event: NOTIFY pos_events dari fungsi database.
 * Klien melakukan resync data setiap kali event masuk atau koneksi pulih.
 */
export async function GET(request: NextRequest) {
  const url = process.env.DATABASE_URL;
  if (!url) return new Response("DATABASE_URL belum diatur", { status: 500 });

  const client = new Client({
    connectionString: url,
    ssl: /supabase\.(co|com)|sslmode=require/.test(url) ? { rejectUnauthorized: false } : undefined,
  });

  try {
    await client.connect();
    await client.query("LISTEN pos_events");
  } catch (error) {
    console.error("SSE listen gagal", error);
    return new Response("Realtime tidak tersedia", { status: 503 });
  }

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };

      send("ready", { ok: true });

      client.on("notification", (message) => {
        let payload: unknown = {};
        try {
          payload = message.payload ? JSON.parse(message.payload) : {};
        } catch {
          payload = {};
        }
        send("change", payload);
      });

      client.on("error", () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {}
      });

      const heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch {
          closed = true;
        }
      }, 25_000);

      const shutdown = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        client.end().catch(() => {});
        try {
          controller.close();
        } catch {}
      };

      request.signal.addEventListener("abort", shutdown);
      setTimeout(shutdown, 1000 * 60 * 60 * 8);
    },
    cancel() {
      closed = true;
      client.end().catch(() => {});
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
