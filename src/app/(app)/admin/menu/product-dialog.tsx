"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatIDR, formatNumber } from "@/lib/format";
import { saveProduct, type ProductInput } from "@/actions/menu";
import { useToast } from "@/components/toast";
import type { Category, Product } from "@/lib/types";

export function ProductDialog({
  open,
  product,
  categories,
  onClose,
  onSaved,
}: {
  open: boolean;
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("0");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [available, setAvailable] = useState(true);
  const [sortOrder, setSortOrder] = useState("0");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setCategoryId(product?.category_id ?? categories.find((category) => category.is_active)?.id ?? "");
    setPrice(String(product?.price ?? 0));
    setDescription(product?.description ?? "");
    setImage(product?.image_url ?? null);
    setAvailable(product?.is_available ?? true);
    setSortOrder(String(product?.sort_order ?? 0));
    setError(null);
  }, [open, product, categories]);

  if (!open) return null;

  const priceValue = Number(price.replace(/\D/g, "") || 0);

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Upload gagal.");
      setImage(data.url);
      toast("Foto berhasil diunggah.", "success");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload gagal.");
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!name.trim() || name.trim().length < 2) return setError("Nama menu minimal 2 karakter.");
    if (!categoryId) return setError("Pilih kategori menu.");
    if (priceValue < 0) return setError("Harga tidak valid.");

    const payload: ProductInput = {
      id: product?.id,
      name: name.trim(),
      category_id: categoryId,
      price: priceValue,
      description: description.trim() || null,
      image_url: image,
      is_available: available,
      sort_order: Number(sortOrder.replace(/\D/g, "") || 0),
    };

    setSaving(true);
    setError(null);
    const result = await saveProduct(payload);
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Gagal menyimpan menu.");
      return;
    }
    toast(product ? "Perubahan menu disimpan." : "Menu baru ditambahkan.", "success");
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm" onClick={saving ? undefined : onClose} />
      <div className="relative z-10 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-cream shadow-2xl animate-rise sm:max-h-[92dvh] sm:max-w-[560px] sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-forest-900/[0.08] bg-white px-5 py-3.5">
          <div>
            <p className="label">{product ? "Edit menu" : "Menu baru"}</p>
            <h2 className="text-[15px] font-extrabold text-forest-950">
              {product ? product.name : "Tambahkan menu ke katalog"}
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-forest-900/5"
            aria-label="Tutup"
          >
            <X size={17} />
          </button>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">
          <div className="flex gap-3">
            <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-sand ring-1 ring-forest-900/10">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="Foto menu" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center text-muted/50">
                  <ImagePlus size={22} />
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 grid place-items-center bg-forest-950/50">
                  <Loader2 size={18} className="animate-spin text-cream" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-center gap-1.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="h-9 rounded-lg border border-forest-900/10 bg-white text-[11.5px] font-semibold text-forest-800 transition hover:border-forest-600/40"
              >
                {image ? "Ganti foto" : "Unggah foto"}
              </button>
              {image && (
                <button
                  type="button"
                  onClick={() => setImage(null)}
                  className="flex h-8 items-center justify-center gap-1 rounded-lg text-[11px] font-semibold text-ember/80 transition hover:bg-ember/5"
                >
                  <Trash2 size={12} /> Hapus foto
                </button>
              )}
              <p className="text-[9.5px] leading-snug text-muted">JPG/PNG/WEBP, maks 4 MB. Rasio 4:3 disarankan.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                  event.target.value = "";
                }}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Nama menu</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value.slice(0, 80))}
                placeholder="mis. Mie Ayam Bakso"
                className="input h-10 text-[12.5px]"
              />
            </label>

            <label>
              <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Kategori</span>
              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="input h-10 text-[12.5px]"
              >
                <option value="">Pilih kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Harga</span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-muted">Rp</span>
                <input
                  inputMode="numeric"
                  value={formatNumber(priceValue)}
                  onChange={(event) => setPrice(event.target.value.replace(/\D/g, "").slice(0, 8))}
                  className="input num h-10 pl-9 text-[12.5px] font-bold"
                />
              </div>
              <span className="mt-1 block text-[9.5px] text-muted">{formatIDR(priceValue)}</span>
            </label>

            <label className="sm:col-span-2">
              <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Deskripsi singkat</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value.slice(0, 240))}
                rows={2}
                placeholder="Topping, rasa, atau catatan singkat"
                className="input resize-none py-2 text-[12px]"
              />
            </label>

            <label>
              <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Urutan tampil</span>
              <input
                inputMode="numeric"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value.replace(/\D/g, "").slice(0, 3))}
                className="input h-10 text-[12.5px]"
              />
            </label>

            <div>
              <span className="mb-1 block text-[11.5px] font-semibold text-forest-900">Ketersediaan</span>
              <button
                type="button"
                onClick={() => setAvailable((value) => !value)}
                className={cn(
                  "flex h-10 w-full items-center justify-between rounded-xl border px-3 text-[12px] font-semibold transition",
                  available ? "border-forest-600/30 bg-forest-50 text-forest-800" : "border-forest-900/10 bg-sand text-muted"
                )}
              >
                {available ? "Tersedia" : "Habis / nonaktif"}
                <span className={cn("h-5 w-9 rounded-full p-0.5 transition", available ? "bg-forest-700" : "bg-forest-900/20")}>
                  <span
                    className={cn(
                      "block h-4 w-4 rounded-full bg-white shadow-sm transition",
                      available ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </span>
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-3 rounded-lg border border-ember/20 bg-ember/[0.06] px-3 py-2 text-[11.5px] font-medium text-ember">
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-2 border-t border-forest-900/[0.08] bg-white p-4">
          <button
            onClick={onClose}
            disabled={saving}
            className="h-11 flex-1 rounded-xl border border-forest-900/15 text-[12.5px] font-semibold text-forest-800 transition hover:bg-forest-50"
          >
            Batal
          </button>
          <button
            onClick={submit}
            disabled={saving || uploading}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-forest-700 text-[12.5px] font-bold text-cream transition hover:bg-forest-800 disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? "Menyimpan…" : "Simpan menu"}
          </button>
        </div>
      </div>
    </div>
  );
}
