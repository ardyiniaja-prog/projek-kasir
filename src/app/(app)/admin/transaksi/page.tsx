import Link from "next/link";
import { Download, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { searchOrders } from "@/lib/queries";
import { formatIDR, formatNumber, todayISO, TZ } from "@/lib/format";
import { OrdersTable } from "@/components/orders-table";

export const metadata = { title: "Transaksi" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function text(value: string | string[] | undefined, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function daysAgo(days: number) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() - days * 86400000));
}

export default async function AdminTransactionsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser(["admin"]);
  const sp = await searchParams;
  const from = text(sp.from, daysAgo(6));
  const to = text(sp.to, todayISO());
  const q = text(sp.q);
  const status = text(sp.status, "ALL");
  const method = text(sp.method, "ALL");

  const { orders, revenue, count } = await searchOrders({ from, to, q, status, method, limit: 300 });
  const valid = orders.filter((order) => order.status !== "CANCELLED");
  const items = valid.reduce((sum, order) => sum + order.item_count, 0);
  const average = valid.length > 0 ? Math.round(revenue / valid.length) : 0;

  const exportQuery = new URLSearchParams({ from, to, status, method, ...(q ? { q } : {}) }).toString();

  return (
    <div className="min-h-[calc(100dvh-56px)] px-4 py-5 lg:min-h-dvh lg:px-7 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Laporan</p>
          <h1 className="mt-1 text-[22px] font-extrabold tracking-tight text-forest-950">Transaksi &amp; omzet</h1>
          <p className="mt-0.5 text-[11.5px] text-muted">Semua transaksi tersimpan permanen dan dapat diaudit.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/transaksi?from=${daysAgo(6)}&to=${todayISO()}`}
            className="hidden h-10 items-center rounded-xl border border-forest-900/10 bg-white px-3 text-[11.5px] font-semibold text-forest-800 sm:flex"
          >
            7 hari
          </Link>
          <Link
            href={`/admin/transaksi?from=${daysAgo(29)}&to=${todayISO()}`}
            className="hidden h-10 items-center rounded-xl border border-forest-900/10 bg-white px-3 text-[11.5px] font-semibold text-forest-800 sm:flex"
          >
            30 hari
          </Link>
          <a
            href={`/api/export/orders?${exportQuery}`}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 text-[12px] font-bold text-cream shadow-soft transition hover:bg-forest-800"
          >
            <Download size={14} /> Ekspor CSV
          </a>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <Summary label="Omzet periode" value={formatIDR(revenue)} accent />
        <Summary label="Transaksi" value={formatNumber(count)} />
        <Summary label="Item terjual" value={formatNumber(items)} />
        <Summary label="Rata-rata" value={formatIDR(average)} />
      </div>

      <form className="mt-3 rounded-2xl border border-forest-900/[0.08] bg-white p-3 shadow-soft" method="get">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_140px_140px_150px_140px_auto]">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted/60" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari no. transaksi / antrean…"
              className="input h-10 pl-9 text-[12px]"
            />
          </div>
          <input type="date" name="from" defaultValue={from} className="input h-10 text-[12px]" aria-label="Dari" />
          <input type="date" name="to" defaultValue={to} className="input h-10 text-[12px]" aria-label="Sampai" />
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

      <div className="mt-3 overflow-hidden rounded-2xl border border-forest-900/[0.08] bg-white shadow-soft">
        <OrdersTable orders={orders} showCashier />
      </div>
    </div>
  );
}

function Summary({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-3.5 ${accent ? "border-forest-800 bg-forest-800 text-cream" : "border-forest-900/[0.08] bg-white"}`}>
      <p className={`text-[9.5px] font-bold uppercase tracking-[0.14em] ${accent ? "text-cream/50" : "text-muted"}`}>
        {label}
      </p>
      <p className={`num mt-1.5 text-[18px] font-extrabold leading-none tracking-tight ${accent ? "text-cream" : "text-forest-950"}`}>
        {value}
      </p>
    </div>
  );
}
