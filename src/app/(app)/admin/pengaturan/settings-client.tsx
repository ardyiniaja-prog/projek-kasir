"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Loader2, MonitorPlay, Save, Soup, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/cn";
import { saveStoreSettings } from "@/actions/settings";
import { useToast } from "@/components/toast";
import { ImageUploader } from "@/components/image-uploader";
import { queueLabel } from "@/lib/format";
import type { StoreSettings } from "@/lib/types";

export function SettingsClient({ initial }: { initial: StoreSettings }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (form.store_name.trim().length < 2) return toast("Nama usaha minimal 2 karakter.", "error");
    if (!form.hero_image_url) return toast("Foto display wajib diisi.", "error");

    setSaving(true);
    const result = await saveStoreSettings({
      store_name: form.store_name.trim(),
      tagline: form.tagline.trim(),
      logo_url: form.logo_url,
      hero_image_url: form.hero_image_url,
      address: form.address,
      phone: form.phone,
      open_hours: form.open_hours,
      display_message: form.display_message,
      sound_enabled: form.sound_enabled,
      announce_voice: form.announce_voice,
    });
    setSaving(false);
    if (!result.ok) return toast(result.error ?? "Gagal menyimpan.", "error");
    toast("Pengaturan usaha disimpan.", "success");
    router.refresh();
  };

  return (
    <div className="min-h-[calc(100dvh-56px)] px-4 py-5 lg:min-h-dvh lg:px-7 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Konfigurasi</p>
          <h1 className="mt-1 text-[22px] font-extrabold tracking-tight text-forest-950">Pengaturan usaha</h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Identitas, foto display, dan suara antrean yang tampil di layar pelanggan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/display"
            target="_blank"
            className="flex h-10 items-center gap-1.5 rounded-xl border border-forest-900/10 bg-white px-3 text-[12px] font-semibold text-forest-800"
          >
            Pratinjau layar <ArrowUpRight size={13} />
          </Link>
          <button
            onClick={save}
            disabled={saving}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-forest-700 px-4 text-[12px] font-bold text-cream shadow-soft transition hover:bg-forest-800 disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </header>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
            <h2 className="text-[13px] font-extrabold text-forest-950">Identitas usaha</h2>
            <p className="text-[10.5px] text-muted">Tampil di kasir, struk, dan layar antrean.</p>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Nama usaha</span>
                <input
                  value={form.store_name}
                  onChange={(event) => set("store_name", event.target.value.slice(0, 80))}
                  className="input h-10 text-[12.5px]"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Tagline</span>
                <input
                  value={form.tagline}
                  onChange={(event) => set("tagline", event.target.value.slice(0, 140))}
                  className="input h-10 text-[12.5px]"
                />
              </label>
              <label>
                <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Alamat</span>
                <input
                  value={form.address ?? ""}
                  onChange={(event) => set("address", event.target.value.slice(0, 200))}
                  className="input h-10 text-[12.5px]"
                  placeholder="Jl. Contoh No. 1, Jakarta"
                />
              </label>
              <label>
                <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Telepon / WhatsApp</span>
                <input
                  value={form.phone ?? ""}
                  onChange={(event) => set("phone", event.target.value.slice(0, 30))}
                  className="input h-10 text-[12.5px]"
                  placeholder="0812…"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Jam operasional</span>
                <input
                  value={form.open_hours}
                  onChange={(event) => set("open_hours", event.target.value.slice(0, 80))}
                  className="input h-10 text-[12.5px]"
                />
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
            <h2 className="text-[13px] font-extrabold text-forest-950">Tampilan display</h2>
            <p className="text-[10.5px] text-muted">Foto cinematic di sisi kanan layar dan pesan untuk pelanggan.</p>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <div className="w-[160px] max-w-full shrink-0">
                <ImageUploader
                  label="Logo usaha"
                  value={form.logo_url}
                  onChange={(value) => set("logo_url", value)}
                  hint="Rasio 1:1, minimal 200×200 px."
                  aspect="aspect-square"
                />
              </div>
              <div className="min-w-0 flex-1">
                <ImageUploader
                  label="Foto cinematic"
                  value={form.hero_image_url}
                  onChange={(value) => set("hero_image_url", value ?? "")}
                  hint="Rasio 16:9, resolusi tinggi. Foto ini dominan di layar pelanggan."
                  aspect="aspect-[16/9]"
                />
              </div>
            </div>

            <label className="mt-3 block">
              <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Pesan singkat pelanggan</span>
              <textarea
                value={form.display_message}
                onChange={(event) => set("display_message", event.target.value.slice(0, 200))}
                rows={2}
                className="input resize-none py-2 text-[12px]"
              />
            </label>
          </section>

          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4 shadow-soft">
            <h2 className="text-[13px] font-extrabold text-forest-950">Suara antrean</h2>
            <div className="mt-2 space-y-2.5">
              <Toggle
                label="Nada notifikasi"
                hint="Denting saat nomor baru dipanggil"
                checked={form.sound_enabled}
                onChange={(value) => set("sound_enabled", value)}
              />
              <Toggle
                label="Pengumuman suara"
                hint="Membacakan nomor dalam Bahasa Indonesia"
                checked={form.announce_voice}
                onChange={(value) => set("announce_voice", value)}
              />
            </div>
            <p className="mt-2 text-[9.5px] leading-relaxed text-muted/80">
              Perangkat display perlu satu klik “Aktifkan suara” karena kebijakan autoplay browser.
            </p>
          </section>
        </div>

        <div className="space-y-4">
          <section className="xl:sticky xl:top-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[12px] font-extrabold text-forest-950">Pratinjau layar</h2>
              <span className="text-[9.5px] text-muted">16:9</span>
            </div>
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-forest-950 shadow-lift">
              {form.hero_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.hero_image_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/40 to-transparent" />
              <div className="absolute inset-y-0 left-0 flex w-[52%] flex-col justify-between p-3.5">
                <div className="flex items-center gap-1.5">
                  {form.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.logo_url} alt="" className="h-6 w-6 rounded-md object-cover" />
                  ) : (
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-cream/10 text-gold">
                      <Soup size={12} strokeWidth={1.8} />
                    </span>
                  )}
                  <span className="truncate text-[9px] font-extrabold text-cream">{form.store_name}</span>
                </div>

                <div>
                  <p className="text-[6px] font-bold uppercase tracking-[0.2em] text-gold/80">Sedang dipanggil</p>
                  <p className="num text-[34px] font-extrabold leading-none text-cream">{queueLabel(14)}</p>
                  <div className="mt-1.5 flex gap-1">
                    {["A-015", "A-016"].map((code) => (
                      <span key={code} className="num rounded bg-cream/10 px-1.5 py-0.5 text-[6px] font-bold text-cream/70">
                        {code}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="line-clamp-2 text-[5.5px] leading-snug text-cream/40">{form.display_message}</p>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-forest-900/[0.08] bg-white p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-forest-900">Status suara</span>
                {form.sound_enabled ? (
                  <span className="flex items-center gap-1 text-[9.5px] font-bold text-forest-700">
                    <Volume2 size={11} /> Aktif
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[9.5px] font-bold text-muted">
                    <VolumeX size={11} /> Nonaktif
                  </span>
                )}
              </div>
              <p className="mt-1 text-[9px] leading-relaxed text-muted">
                Nomor yang dipanggil akan beranimasi dan berbunyi di layar pelanggan.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-forest-900/[0.08] bg-white p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-forest-50 text-forest-700">
                <MonitorPlay size={14} />
              </span>
              <h2 className="text-[12px] font-extrabold text-forest-950">Menjalankan layar antrean</h2>
            </div>
            <ol className="mt-3 space-y-2.5">
              {[
                "Buka alamat layar antrean di TV atau monitor pelanggan.",
                "Klik “Aktifkan suara” satu kali agar notifikasi dapat berbunyi.",
                "Biarkan tab tetap terbuka. Nomor dan status tersinkron otomatis.",
              ].map((step, index) => (
                <li key={step} className="flex gap-2.5">
                  <span className="num mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-forest-900/[0.06] text-[8.5px] font-extrabold text-forest-800">
                    {index + 1}
                  </span>
                  <span className="text-[9.5px] leading-relaxed text-muted">{step}</span>
                </li>
              ))}
            </ol>
            <Link
              href="/display"
              target="_blank"
              className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-forest-900/10 py-2 text-[10px] font-bold text-forest-800 transition hover:bg-forest-50"
            >
              Buka layar antrean <ArrowUpRight size={11} />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

function Toggle({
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
        type="button"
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
