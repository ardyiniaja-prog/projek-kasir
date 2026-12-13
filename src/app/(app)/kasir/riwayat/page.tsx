import Link from "next/link";
import { CalendarRange, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { searchOrders } from "@/lib/queries";
import { formatDate, formatIDR, todayISO } from "@/lib/format";
import { OrdersTable } from "@/components/orders-table";

export const metadata = { title: "Riwayat" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function text(value: string | string[] | undefined, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function daysAgo(days: number) {
  const date = new Date(Date.now() - days * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export default async function RiwayatPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser();
  const sp = await searchParams;
  const from = text(sp.from, todayISO());
  const to = text(sp.to, from);
  const q = text(sp.q);
  const status = text(sp.status, "ALL");
  const method = text(sp.method, "ALL");

  const { orders, revenue, count } = await searchOrders({ from, to, q, status, method });

  return (
    <div className="min-h-[calc(100dvh-56px)] px-4 py-5 lg:min-h-dvh lg:px-7 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[19px] font-extrabold tracking-tight text-forest-950">Riwayat transaksi</h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Cari transaksi berdasarkan nomor, nomor antrean, atau rentang tanggal.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <Link
            href="/kasir/riwayat"
            className="rounded-lg border border-forest-900/10 bg-white px-2.5 py-1.5 font-semibold text-forest-800 transition hover:border-forest-600/40"
          >
            Hari ini
          </Link>
          <Link
            href={`/kasir/riwayat?from=${daysAgo(6)}&to=${todayISO()}`}
            className="rounded-lg border border-forest-900/10 bg-white px-2.5 py-1.5 font-semibold text-forest-800 transition hover:border-forest-600/40"
          >
            7 hari
          </Link>
        </div>
      </header>

      <form className="mt-4 rounded-2xl border border-forest-900/[0.08] bg-white p-3 shadow-soft" method="get">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_140px_140px_150px_140px_auto]">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted/60" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari no. transaksi atau antrean…"
              className="input h-10 pl-9 text-[12px]"
            />
          </div>
          <input type="date" name="from" defaultValue={from} className="input h-10 text-[12px]" aria-label="Dari tanggal" />
          <input type="date" name="to" defaultValue={to} className="input h-10 text-[12px]" aria-label="Sampai tanggal" />
          <select name="status" defaultValue={status} className="input h-10 text-[12px]">
            <option value="ALL">Semua status</option>
            <option value="WAITING">Menunggu</option>
            <option value="CALLED">Dipanggil</option>
            <option value="PROCESSING">Diproses</option>
            <option value="COMPLETED">Selesai</option>
            <option value="CANCELLED">Dibatalkan</option>
          </select>
          <select name="method" defaultValue={method} className="input h-10 text-[12px]">
            <option value="ALL">Semua metode</option>
            <option value="CASH">Tunai</option>
            <option value="QRIS">QRIS</option>
            <option value="TRANSFER">Transfer</option>
          </select>
          <button className="h-10 rounded-xl bg-forest-700 px-4 text-[12px] font-bold text-cream transition hover:bg-forest-800">
            Terapkan
          </button>
        </div>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted">
        <CalendarRange size={13} />
        <span>
          {formatDate(from)} — {formatDate(to)}
        </span>
        <span className="text-forest-900/20">•</span>
        <span>
          <strong className="text-forest-900">{count}</strong> transaksi
        </span>
        <span className="text-forest-900/20">•</span>
        <span>
          Omzet <strong className="num text-forest-900">{formatIDR(revenue)}</strong>
        </span>
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border border-forest-900/[0.08] bg-white shadow-soft">
        <OrdersTable orders={orders} />
      </div>

      {count >= 200 && (
        <p className="mt-2 text-center text-[10.5px] text-muted">
          Menampilkan maksimal 200 transaksi. Persempit rentang tanggal untuk hasil lain.
        </p>
      )}
    </div>
  );
}
