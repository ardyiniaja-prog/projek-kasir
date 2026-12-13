import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { BrandLockup } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata = { title: "Masuk" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/kasir");

  const settings = await getSettings();

  return (
    <main className="grid min-h-dvh bg-cream lg:grid-cols-[1fr_46%]">
      <section className="flex flex-col px-6 py-7 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <BrandLockup storeName={settings.store_name} logoUrl={settings.logo_url} href="/login" />
          <Link
            href="/display"
            className="hidden items-center gap-1 text-[12px] font-semibold text-muted transition hover:text-forest-700 sm:flex"
          >
            Layar antrean <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <span className="label mb-3">Area staf</span>
          <h1 className="text-[32px] font-extrabold leading-[1.1] tracking-tight text-forest-950 sm:text-[38px]">
            Masuk ke meja kasir
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            Gunakan akun yang diberikan admin. Setiap transaksi tercatat atas nama Anda.
          </p>

          <LoginForm className="mt-8" />
        </div>

        <p className="text-[11px] text-muted/70">
          © {new Date().getFullYear()} {settings.store_name}. Sistem kasir &amp; antrean digital.
        </p>
      </section>

      <section className="relative hidden overflow-hidden bg-forest-950 lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={settings.hero_image_url}
          alt="Mie ayam"
          className="absolute inset-0 h-full w-full object-cover opacity-90 animate-kenburns"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/55 to-forest-950/10" />
        <div className="absolute inset-0 grain opacity-30" />

        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-12">
          <div className="flex justify-end">
            <span className="rounded-full bg-cream/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-cream/70 ring-1 ring-cream/15 backdrop-blur">
              {settings.open_hours}
            </span>
          </div>

          <div>
            <p className="max-w-[380px] text-[32px] font-extrabold leading-[1.15] tracking-tight text-cream xl:text-[36px]">
              Pesanan cepat.
              <br />
              Antrean tetap tenang.
            </p>
            <p className="mt-3 max-w-[340px] text-[13px] leading-relaxed text-cream/60">
              Satu transaksi membuat nomor antrean otomatis dan langsung tampil di layar pelanggan.
            </p>

            <div className="mt-8 w-full max-w-[360px] rounded-3xl border border-cream/15 bg-cream/[0.07] p-5 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-cream/50">
                  Sedang dipanggil
                </span>
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-gold">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold animate-pulse" /> Live
                </span>
              </div>
              <p className="num mt-1 text-[64px] font-extrabold leading-none text-cream">A-014</p>
              <div className="mt-4 flex items-center gap-2 border-t border-cream/10 pt-3">
                <span className="text-[10px] uppercase tracking-[0.2em] text-cream/40">Berikutnya</span>
                <div className="flex gap-1.5">
                  {["A-015", "A-016", "A-017"].map((q) => (
                    <span
                      key={q}
                      className="num rounded-md bg-cream/10 px-2 py-1 text-[12px] font-bold text-cream/75"
                    >
                      {q}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
