"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ImageOff,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Soup,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatIDR } from "@/lib/format";
import { deleteProduct, toggleProduct } from "@/actions/menu";
import { useToast } from "@/components/toast";
import type { Category, Product } from "@/lib/types";
import { ProductDialog } from "./product-dialog";
import { CategoryDialog } from "./category-dialog";

export function MenuClient({
  categories,
  products,
}: {
  categories: Category[];
  products: Product[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [editing, setEditing] = useState<Product | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchCategory = category === "ALL" || product.category_id === category;
      const matchSearch = !q || product.name.toLowerCase().includes(q) || (product.description ?? "").toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [products, category, search]);

  const available = products.filter((product) => overrides[product.id] ?? product.is_available).length;

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setDialogOpen(true);
  };

  const onAvailability = async (product: Product) => {
    const next = !(overrides[product.id] ?? product.is_available);
    setOverrides((prev) => ({ ...prev, [product.id]: next }));
    setBusy(product.id);
    const result = await toggleProduct(product.id, next);
    setBusy(null);
    if (!result.ok) {
      setOverrides((prev) => ({ ...prev, [product.id]: !next }));
      toast(result.error ?? "Gagal mengubah ketersediaan.", "error");
      return;
    }
    toast(next ? `${product.name} tersedia.` : `${product.name} ditandai habis.`, "success");
    router.refresh();
  };

  const remove = async (product: Product) => {
    setBusy(product.id);
    const result = await deleteProduct(product.id);
    setBusy(null);
    setDeleteTarget(null);
    if (!result.ok) {
      toast(result.error ?? "Gagal menghapus menu.", "info");
      router.refresh();
      return;
    }
    toast(`${product.name} dihapus.`, "success");
    router.refresh();
  };

  return (
    <div className="min-h-[calc(100dvh-56px)] px-4 py-5 lg:min-h-dvh lg:px-7 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Katalog</p>
          <h1 className="mt-1 text-[22px] font-extrabold tracking-tight text-forest-950">Menu &amp; harga</h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            {products.length} menu · {available} tersedia · {products.length - available} habis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCategoryOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-forest-900/10 bg-white px-3 text-[12px] font-semibold text-forest-800 transition hover:border-forest-600/40"
          >
            <Layers size={14} /> Kategori
          </button>
          <button
            onClick={openNew}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 text-[12px] font-bold text-cream shadow-soft transition hover:bg-forest-800"
          >
            <Plus size={15} /> Tambah menu
          </button>
        </div>
      </header>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-[280px] sm:flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted/60" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari menu…"
            className="input h-10 pl-9 text-[12px]"
          />
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          <FilterChip active={category === "ALL"} onClick={() => setCategory("ALL")}>
            Semua
          </FilterChip>
          {categories.map((item) => (
            <FilterChip key={item.id} active={category === item.id} onClick={() => setCategory(item.id)}>
              {item.name}
              {!item.is_active && <span className="ml-1 text-[9px] opacity-60">(off)</span>}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border border-forest-900/[0.08] bg-white shadow-soft">
        <div className="hidden grid-cols-[60px_1fr_120px_110px_90px_76px] items-center gap-3 border-b border-forest-900/[0.06] px-4 py-2.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted md:grid">
          <span>Foto</span>
          <span>Menu</span>
          <span>Kategori</span>
          <span className="text-right">Harga</span>
          <span className="text-center">Status</span>
          <span className="text-right">Aksi</span>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sand text-forest-700/50">
              <Soup size={20} />
            </span>
            <p className="text-[13px] font-bold text-forest-900">Menu tidak ditemukan</p>
            <p className="text-[11.5px] text-muted">Ubah filter atau tambahkan menu baru.</p>
          </div>
        ) : (
          <div className="divide-y divide-forest-900/[0.05]">
            {filtered.map((product) => {
              const isAvailable = overrides[product.id] ?? product.is_available;
              return (
                <div
                  key={product.id}
                  className="grid grid-cols-[48px_1fr_auto] items-center gap-3 px-3 py-2.5 transition hover:bg-forest-50/40 md:grid-cols-[60px_1fr_120px_110px_90px_76px] md:px-4"
                >
                  <div className="h-12 w-12 overflow-hidden rounded-lg bg-sand ring-1 ring-forest-900/[0.06]">
                    {product.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted/40">
                        <ImageOff size={15} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-bold text-forest-950">{product.name}</p>
                    <p className="truncate text-[10.5px] text-muted">{product.description ?? "—"}</p>
                    <p className="num mt-0.5 text-[11px] font-bold text-forest-800 md:hidden">{formatIDR(product.price)}</p>
                  </div>

                  <span className="hidden text-[11px] font-medium text-forest-800 md:block">{product.category_name}</span>
                  <span className="num hidden text-right text-[12px] font-extrabold text-forest-950 md:block">
                    {formatIDR(product.price)}
                  </span>

                  <div className="hidden justify-center md:flex">
                    <button
                      onClick={() => onAvailability(product)}
                      disabled={busy === product.id}
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2 py-1 text-[9.5px] font-bold transition",
                        isAvailable ? "bg-forest-100 text-forest-700" : "bg-sand text-muted"
                      )}
                    >
                      {busy === product.id ? <Loader2 size={10} className="animate-spin" /> : null}
                      {isAvailable ? "Tersedia" : "Habis"}
                    </button>
                  </div>

                  <div className="col-start-3 row-start-2 flex items-center justify-end gap-1 md:col-start-auto md:row-start-auto">
                    <button
                      onClick={() => onAvailability(product)}
                      className={cn(
                        "rounded-md px-1.5 py-1 text-[9.5px] font-bold md:hidden",
                        isAvailable ? "bg-forest-100 text-forest-700" : "bg-sand text-muted"
                      )}
                    >
                      {isAvailable ? "Tersedia" : "Habis"}
                    </button>
                    <button
                      onClick={() => openEdit(product)}
                      className="grid h-7 w-7 place-items-center rounded-md text-muted transition hover:bg-forest-900/5 hover:text-forest-800"
                      aria-label={`Edit ${product.name}`}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(product)}
                      className="grid h-7 w-7 place-items-center rounded-md text-muted transition hover:bg-ember/10 hover:text-ember"
                      aria-label={`Hapus ${product.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProductDialog
        open={dialogOpen}
        product={editing}
        categories={categories}
        onClose={() => setDialogOpen(false)}
        onSaved={() => {
          setDialogOpen(false);
          router.refresh();
        }}
      />

      <CategoryDialog
        open={categoryOpen}
        categories={categories}
        onClose={() => setCategoryOpen(false)}
        onChanged={() => router.refresh()}
      />

      {deleteTarget && (
        <div className="fixed inset-0 z-[70] grid place-items-center px-4">
          <div className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
          <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-5 shadow-lift animate-rise">
            <div className="flex items-start justify-between">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-ember/10 text-ember">
                <Trash2 size={17} />
              </span>
              <button onClick={() => setDeleteTarget(null)} className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-forest-900/5">
                <X size={15} />
              </button>
            </div>
            <h3 className="mt-3 text-[14px] font-extrabold text-forest-950">Hapus “{deleteTarget.name}”?</h3>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Menu yang sudah pernah terjual akan dinonaktifkan agar riwayat transaksi tetap utuh.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="h-10 flex-1 rounded-xl border border-forest-900/15 text-[12.5px] font-semibold text-forest-800"
              >
                Batal
              </button>
              <button
                onClick={() => remove(deleteTarget)}
                disabled={busy === deleteTarget.id}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ember text-[12.5px] font-bold text-white disabled:opacity-60"
              >
                {busy === deleteTarget.id && <Loader2 size={13} className="animate-spin" />} Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition",
        active ? "bg-forest-700 text-cream" : "border border-forest-900/10 bg-white text-forest-800 hover:border-forest-600/30"
      )}
    >
      {children}
    </button>
  );
}
