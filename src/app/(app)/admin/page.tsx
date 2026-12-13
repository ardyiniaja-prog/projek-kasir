import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  Clock3,
  MonitorPlay,
  ReceiptText,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  getDailyRevenue,
  getPaymentBreakdown,
  getQueueCounter,
  getRecentOrders,
  getTodaySummary,
  getTopProducts,
} from "@/lib/queries";
import { formatDate, formatIDR, formatNumber, queueLabel, TZ } from "@/lib/format";
import { OrdersTable } from "@/components/orders-table";

export const metadata = { title: "Dashboard" };

const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default async function AdminDashboard() {
  const user = await requireUser(["admin"]);
  const [summary, revenue, top, payments, recent, counter] = await Promise.all([
    getTodaySummary(),
    getDailyRevenue(7),
    getTopProducts(7, 5),
    getPaymentBreakdown(1),
    getRecentOrders(6),
    getQueueCounter(),
  ]);

  const bestRevenue = Math.max(...revenue.map((day) => day.total), 0);
  const maxRevenue = Math.max(bestRevenue, 1);
  const paymentTotal = payments.reduce((sum, row) => sum + row.total, 0);
  const today = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date());

  return (
    <div className="min-h-[calc(100dvh-56px)] px-4 py-5 lg:min-h-dvh lg:px-7 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Ringkasan operasional</p>
          <h1 className="mt-1 text-[22px] font-extrabold tracking-tight text-forest-950">
            Selamat datang, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-0.5 text-[11.5px] text-muted">{today}</p>
        </div>
        <Link
          href="/display"
          target="_blank"
          className="flex h-10 items-center gap-2 rounded-xl border border-forest-900/10 bg-white px-3.5 text-[12px] font-semibold text-forest-800 transition hover:border-forest-600/40"
        >
          <MonitorPlay size={15} /> Buka layar antrean <ArrowUpRight size={13} />
        </Link>
      </header>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-forest-900 p-4 text-cream shadow-lift">
          <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gold/10 blur-2xl" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cream/45">Omzet hari ini</p>
              <p className="num mt-2 text-[26px] font-extrabold leading-none tracking-tight">
                {formatIDR(summary.revenue)}
              </p>
              <p className="mt-2 text-[10.5px] text-cream/45">{summary.orders} transaksi tercatat</p>
            </div>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gold/15 text-gold">
              <Wallet size={16} />
            </span>
          </div>
        </div>

        <StatCard
          label="Transaksi hari ini"
          value={formatNumber(summary.orders)}
          hint={`${formatNumber(summary.items)} item terjual`}
          icon={<ReceiptText size={16} />}
        />
        <StatCard
          label="Antrean aktif"
          value={formatNumber(summary.active)}
          hint={`${summary.waiting} menunggu dipanggil`}
          icon={<Users size={16} />}
          accent="gold"
        />
        <StatCard
          label="Rata-rata / transaksi"
          value={formatIDR(summary.average)}
          hint="Nilai belanja rata-rata"
          icon={<TrendingUp size={16} />}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[13px] font-extrabold text-forest-950">Omzet 7 hari terakhir</h2>
              <p className="text-[10.5px] text-muted">Total transaksi per hari operasional</p>
            </div>
            <span className="num rounded-lg bg-forest-50 px-2 py-1 text-[10px] font-bold text-forest-700">
              7 hari
            </span>
          </div>

          <div className="relative mt-5 flex h-[168px] items-end gap-2 border-b border-forest-900/[0.06] pb-0 sm:gap-3">
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-forest-900/[0.05]" />
            <div className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-dashed border-forest-900/[0.05]" />
            <div className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-dashed border-forest-900/[0.05]" />
            {revenue.map((day) => {
              const date = new Date(`${day.date}T12:00:00+07:00`);
              const height = Math.max(3, Math.round((day.total / maxRevenue) * 100));
              const isToday = day.date === revenue[revenue.length - 1]?.date;
              return (
                <div key={day.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="num text-[9px] font-bold text-forest-800 opacity-0 transition group-hover:opacity-100">
                    {formatIDR(day.total)}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        isToday ? "bg-forest-700" : "bg-forest-200 group-hover:bg-forest-300"
                      }`}
                      style={{ height: `${height}%` }}
                      title={`${day.date}: ${formatIDR(day.total)}`}
                    />
                  </div>
                  <span className={`text-[9.5px] font-semibold ${isToday ? "text-forest-900" : "text-muted"}`}>
                    {DAY_SHORT[date.getUTCDay()]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-forest-900/[0.06] pt-3">
            <div>
              <p className="text-[9.5px] uppercase tracking-wider text-muted">7 hari</p>
              <p className="num text-[12.5px] font-extrabold text-forest-900">
                {formatIDR(revenue.reduce((sum, day) => sum + day.total, 0))}
              </p>
            </div>
            <div>
              <p className="text-[9.5px] uppercase tracking-wider text-muted">Transaksi</p>
              <p className="num text-[12.5px] font-extrabold text-forest-900">
                {formatNumber(revenue.reduce((sum, day) => sum + day.count, 0))}
              </p>
            </div>
            <div>
              <p className="text-[9.5px] uppercase tracking-wider text-muted">Hari terbaik</p>
              <p className="num text-[12.5px] font-extrabold text-forest-900">
                {bestRevenue > 0 ? formatIDR(bestRevenue) : "—"}
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-4">
          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
            <h2 className="text-[13px] font-extrabold text-forest-950">Metode pembayaran</h2>
            <p className="text-[10.5px] text-muted">Hari ini</p>
            <div className="mt-3 space-y-2.5">
              {payments.length === 0 && <p className="py-3 text-[11px] text-muted">Belum ada pembayaran hari ini.</p>}
              {payments.map((row) => {
                const percent = paymentTotal > 0 ? Math.round((row.total / paymentTotal) * 100) : 0;
                return (
                  <div key={row.method}>
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="flex items-center gap-1.5 font-semibold text-forest-800">
                        <Banknote size={12} />
                        {row.method === "CASH" ? "Tunai" : row.method === "QRIS" ? "QRIS" : "Transfer"}
                      </span>
                      <span className="num font-bold text-forest-900">{formatIDR(row.total)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-forest-900/[0.06]">
                        <div className="h-full rounded-full bg-forest-600" style={{ width: `${percent}%` }} />
                      </div>
                      <span className="num w-7 text-right text-[9px] text-muted">{percent}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[13px] font-extrabold text-forest-950">Menu terlaris</h2>
                <p className="text-[10.5px] text-muted">7 hari terakhir</p>
              </div>
            </div>
            <div className="mt-2 divide-y divide-forest-900/[0.05]">
              {top.length === 0 && <p className="py-3 text-[11px] text-muted">Belum ada penjualan.</p>}
              {top.map((item, index) => (
                <div key={item.product_name} className="flex items-center gap-2.5 py-2">
                  <span className="num grid h-5 w-5 place-items-center rounded-md bg-sand text-[9px] font-bold text-forest-800">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-forest-900">
                    {item.product_name}
                  </span>
                  <span className="num text-[10px] font-bold text-forest-700">{item.qty}×</span>
                  <span className="num w-16 text-right text-[10px] text-muted">{formatIDR(item.revenue)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="overflow-hidden rounded-2xl border border-forest-900/[0.08] bg-white shadow-soft">
          <div className="flex items-center justify-between px-4 py-3">
            <div>
              <h2 className="text-[13px] font-extrabold text-forest-950">Transaksi terbaru</h2>
              <p className="text-[10.5px] text-muted">6 transaksi terakhir</p>
            </div>
            <Link href="/admin/transaksi" className="text-[11px] font-semibold text-forest-700 hover:text-forest-900">
              Lihat semua →
            </Link>
          </div>
          <OrdersTable orders={recent} showCashier compact />
        </section>

        <section className="rounded-2xl bg-gradient-to-br from-forest-800 to-forest-950 p-4 text-cream shadow-lift">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cream/45">Nomor antrean</p>
              <p className="mt-2 text-[11px] text-cream/60">Berikutnya</p>
              <p className="num text-[44px] font-extrabold leading-none tracking-tight text-cream">
                {queueLabel(counter.nextNumber)}
              </p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream/10 text-gold">
              <Clock3 size={17} />
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-cream/10 pt-3 text-[10.5px]">
            <div>
              <p className="text-cream/40">Terakhir dipakai</p>
              <p className="num mt-0.5 font-bold">{counter.lastNumber ? queueLabel(counter.lastNumber) : "—"}</p>
            </div>
            <div>
              <p className="text-cream/40">Tanggal operasional</p>
              <p className="mt-0.5 font-semibold">{formatDate(counter.date)}</p>
            </div>
          </div>
          <Link
            href="/admin/antrian"
            className="mt-4 flex h-9 items-center justify-center gap-1.5 rounded-lg bg-cream/10 text-[11.5px] font-bold text-cream transition hover:bg-cream/15"
          >
            Kelola antrean <ArrowUpRight size={13} />
          </Link>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "forest",
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  accent?: "forest" | "gold";
}) {
  return (
    <div className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
          <p className="num mt-2 truncate text-[22px] font-extrabold leading-none tracking-tight text-forest-950">
            {value}
          </p>
          <p className="mt-2 truncate text-[10.5px] text-muted">{hint}</p>
        </div>
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
            accent === "gold" ? "bg-gold/15 text-[#8a6a2f]" : "bg-forest-50 text-forest-700"
          }`}
        >
          {icon}
        </span>
      </div>
    </div>
  );
}
