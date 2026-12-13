"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ClipboardList,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatIDR, formatNumber } from "@/lib/format";
import { createOrder } from "@/actions/orders";
import { useToast } from "@/components/toast";
import type { Category, Product } from "@/lib/types";
import type { Summary } from "@/lib/queries";
import { PaymentDialog, type PaymentPayload } from "./payment-dialog";
import { QUICK_NOTES, type CartLine } from "./pos-types";

export function PosClient({
  categories,
  products,
  summary,
  cashierName,
  todayLabel,
}: {
  categories: Category[];
  products: Product[];
  summary: Summary;
  cashierName: string;
  todayLabel: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [noteEditing, setNoteEditing] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchCategory = activeCategory === "ALL" || product.category_id === activeCategory;
      const matchQuery = !q || product.name.toLowerCase().includes(q) || (product.description ?? "").toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [products, activeCategory, search]);

  const itemCount = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const total = subtotal;

  const addLine = (product: Product) => {
    if (!product.is_available) {
      toast(`${product.name} sedang habis.`, "error");
      return;
    }
    setLines((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (existing) {
        return prev.map((line) =>
          line.product.id === product.id ? { ...line, qty: Math.min(99, line.qty + 1) } : line
        );
      }
      return [...prev, { key: product.id, product, qty: 1, note: "" }];
    });
  };

  const changeQty = (productId: string, delta: number) => {
    setLines((prev) =>
      prev
        .map((line) =>
          line.product.id === productId ? { ...line, qty: Math.min(99, Math.max(0, line.qty + delta)) } : line
        )
        .filter((line) => line.qty > 0)
    );
  };

  const removeLine = (productId: string) => {
    setLines((prev) => prev.filter((line) => line.product.id !== productId));
    if (noteEditing === productId) setNoteEditing(null);
  };

  const clearCart = () => {
    setLines([]);
    setOrderNote("");
    setNoteEditing(null);
  };

  const setNote = (productId: string, note: string) => {
    setLines((prev) => prev.map((line) => (line.product.id === productId ? { ...line, note } : line)));
  };

  const qtyInCart = (productId: string) => lines.find((line) => line.product.id === productId)?.qty ?? 0;

  const handleConfirm = async (payload: PaymentPayload) => {
    const result = await createOrder({
      items: lines.map((line) => ({
        product_id: line.product.id,
        quantity: line.qty,
        note: line.note.trim() || null,
      })),
      method: payload.method,
      cashReceived: payload.cashReceived,
      reference: payload.reference,
      confirmManual: payload.confirmManual,
      note: orderNote.trim() || null,
    });

    if (!result.ok) {
      toast(result.error, "error");
      return { ok: false, error: result.error };
    }

    setLines([]);
    setOrderNote("");
    setPayOpen(false);
    setSheetOpen(false);
    toast(`Pembayaran berhasil · ${queueText(result.queueNumber)}`, "success");
    router.push(`/kasir/struk/${result.orderId}`);
    return { ok: true };
  };

  const cartProps = {
    lines,
    itemCount,
    subtotal,
    total,
    orderNote,
    setOrderNote,
    changeQty,
    removeLine,
    setNote,
    noteEditing,
    setNoteEditing,
    onClear: clearCart,
    onPay: () => {
      if (!lines.length) return;
      setPayOpen(true);
    },
  };

  return (
    <div className="flex h-[calc(100dvh-56px)] flex-col lg:h-dvh">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-forest-900/[0.08] bg-cream/85 px-4 backdrop-blur lg:px-6">
        <div className="min-w-0">
          <h1 className="text-[17px] font-extrabold tracking-tight text-forest-950 lg:text-[19px]">Kasir</h1>
          <p className="truncate text-[10.5px] text-muted lg:text-[11px]">
            {todayLabel} · {cashierName}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden rounded-xl border border-forest-900/[0.08] bg-white px-3 py-1.5 sm:block">
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">Omzet hari ini</p>
            <p className="num text-[13px] font-extrabold text-forest-800">{formatIDR(summary.revenue)}</p>
          </div>
          <div className="rounded-xl border border-forest-900/[0.08] bg-white px-3 py-1.5">
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">Antrean aktif</p>
            <p className="num text-[13px] font-extrabold text-forest-800">{formatNumber(summary.active)}</p>
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <section className="flex min-w-0 flex-1 flex-col">
          <div className="shrink-0 px-4 pt-3.5 lg:px-6">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted/70" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari menu…"
                className="input h-11 pl-10 pr-10"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-forest-900/5"
                  aria-label="Hapus pencarian"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0">
              <CategoryPill active={activeCategory === "ALL"} onClick={() => setActiveCategory("ALL")}>
                Semua
              </CategoryPill>
              {categories
                .filter((category) => category.is_active)
                .map((category) => (
                  <CategoryPill
                    key={category.id}
                    active={activeCategory === category.id}
                    onClick={() => setActiveCategory(category.id)}
                  >
                    {category.name}
                  </CategoryPill>
                ))}
            </div>
          </div>

          <div className="scrollbar-thin mt-1 flex-1 overflow-y-auto px-4 pb-28 pt-3 lg:px-6 lg:pb-6">
            {filtered.length === 0 ? (
              <div className="grid place-items-center py-20 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sand text-muted">
                  <Search size={20} />
                </span>
                <p className="mt-3 text-[13px] font-semibold text-forest-900">Menu tidak ditemukan</p>
                <p className="mt-1 text-[11.5px] text-muted">Coba kata kunci lain atau ganti kategori.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
                {filtered.map((product) => {
                  const qty = qtyInCart(product.id);
                  return (
                    <button
                      key={product.id}
                      onClick={() => addLine(product)}
                      disabled={!product.is_available}
                      className={cn(
                        "group relative flex flex-col overflow-hidden rounded-2xl bg-white text-left ring-1 ring-forest-900/[0.06] transition-all duration-300",
                        product.is_available
                          ? "shadow-soft hover:-translate-y-0.5 hover:shadow-lift"
                          : "cursor-not-allowed opacity-70"
                      )}
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.image_url || "/images/hero.webp"}
                          alt={product.name}
                          loading="lazy"
                          className={cn(
                            "h-full w-full object-cover transition duration-500",
                            product.is_available ? "group-hover:scale-[1.04]" : "grayscale"
                          )}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/25 via-transparent to-transparent" />
                        {!product.is_available && (
                          <span className="absolute left-2 top-2 rounded-md bg-charcoal/85 px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-cream">
                            Habis
                          </span>
                        )}
                        {qty > 0 && (
                          <span className="num absolute right-2 top-2 grid h-6 min-w-6 place-items-center rounded-full bg-forest-700 px-1.5 text-[11px] font-extrabold text-cream shadow">
                            {qty}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-2.5">
                        <h3 className="line-clamp-1 text-[12.5px] font-bold leading-snug text-forest-950">
                          {product.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-[10.5px] text-muted">{product.description}</p>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <span className="num text-[13px] font-extrabold text-forest-800">
                            {formatIDR(product.price)}
                          </span>
                          <span
                            className={cn(
                              "grid h-7 w-7 place-items-center rounded-full transition",
                              product.is_available
                                ? "bg-forest-700 text-cream group-hover:bg-forest-800"
                                : "bg-muted/20 text-muted"
                            )}
                          >
                            <Plus size={14} strokeWidth={2.6} />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <aside className="hidden w-[370px] shrink-0 flex-col border-l border-forest-900/[0.08] bg-white lg:flex xl:w-[400px]">
          <CartContents {...cartProps} />
        </aside>
      </div>

      {/* Mobile cart bar */}
      {lines.length > 0 && (
        <div className="fixed inset-x-3 bottom-[68px] z-30 lg:hidden">
          <button
            onClick={() => setSheetOpen(true)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-forest-800 px-4 py-3 text-cream shadow-lift"
          >
            <span className="flex items-center gap-2.5">
              <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-cream/10">
                <ShoppingBag size={17} />
                <span className="num absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[9.5px] font-extrabold text-forest-950">
                  {itemCount}
                </span>
              </span>
              <span className="text-left">
                <span className="block text-[10px] text-cream/55">Total pesanan</span>
                <span className="num block text-[14px] font-extrabold">{formatIDR(total)}</span>
              </span>
            </span>
            <span className="flex items-center gap-1 text-[12.5px] font-bold text-gold">
              Lihat pesanan <ChevronDown size={14} className="rotate-180" />
            </span>
          </button>
        </div>
      )}

      {/* Mobile cart sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[60] flex items-end lg:hidden">
          <div className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm" onClick={() => setSheetOpen(false)} />
          <div className="relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white animate-slideUp">
            <div className="flex items-center justify-between border-b border-forest-900/[0.08] px-4 py-2">
              <span className="mx-auto h-1 w-10 rounded-full bg-forest-900/15" />
              <button
                onClick={() => setSheetOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted"
                aria-label="Tutup keranjang"
              >
                <X size={17} />
              </button>
            </div>
            <CartContents {...cartProps} />
          </div>
        </div>
      )}

      <PaymentDialog
        open={payOpen}
        onClose={() => setPayOpen(false)}
        lines={lines}
        total={total}
        orderNote={orderNote}
        onConfirm={handleConfirm}
      />
    </div>
  );
}

function queueText(n: number) {
  return `A-${String(n).padStart(3, "0")}`;
}

function CategoryPill({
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
        "shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition",
        active
          ? "bg-forest-700 text-cream shadow-sm"
          : "border border-forest-900/10 bg-white text-forest-800 hover:border-forest-600/30"
      )}
    >
      {children}
    </button>
  );
}

function CartContents({
  lines,
  itemCount,
  subtotal,
  total,
  orderNote,
  setOrderNote,
  changeQty,
  removeLine,
  setNote,
  noteEditing,
  setNoteEditing,
  onClear,
  onPay,
}: {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  total: number;
  orderNote: string;
  setOrderNote: (value: string) => void;
  changeQty: (id: string, delta: number) => void;
  removeLine: (id: string) => void;
  setNote: (id: string, note: string) => void;
  noteEditing: string | null;
  setNoteEditing: (id: string | null) => void;
  onClear: () => void;
  onPay: () => void;
}) {
  return (
    <>
      <div className="flex shrink-0 items-center justify-between border-b border-forest-900/[0.08] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <ClipboardList size={17} className="text-forest-700" />
          <h2 className="text-[14px] font-extrabold text-forest-950">Pesanan</h2>
          {itemCount > 0 && (
            <span className="num rounded-full bg-forest-100 px-1.5 py-0.5 text-[10px] font-bold text-forest-700">
              {itemCount} item
            </span>
          )}
        </div>
        {lines.length > 0 && (
          <button className="text-[11px] font-semibold text-ember/80 transition hover:text-ember" onClick={onClear}>
            Kosongkan
          </button>
        )}
      </div>

      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sand/70 text-forest-700/50">
            <ShoppingBag size={24} />
          </span>
          <p className="text-[13px] font-bold text-forest-900">Belum ada pesanan</p>
          <p className="max-w-[210px] text-[11.5px] leading-relaxed text-muted">
            Pilih menu di sebelah kiri. Pesanan akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="scrollbar-thin flex-1 overflow-y-auto divide-y divide-forest-900/[0.06]">
          {lines.map((line) => (
            <div key={line.key} className="px-4 py-3">
              <div className="flex gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={line.product.image_url || "/images/hero.webp"}
                  alt=""
                  className="h-11 w-11 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12.5px] font-bold leading-snug text-forest-950">{line.product.name}</p>
                    <button
                      onClick={() => removeLine(line.product.id)}
                      className="shrink-0 text-muted/60 transition hover:text-ember"
                      aria-label={`Hapus ${line.product.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="num text-[11px] text-muted">
                      {formatIDR(line.product.price)}
                      {line.qty > 1 && <span className="text-muted/70"> × {line.qty}</span>}
                    </p>
                    {line.qty > 1 && (
                      <p className="num text-[11px] font-extrabold text-forest-900">
                        {formatIDR(line.product.price * line.qty)}
                      </p>
                    )}
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setNoteEditing(noteEditing === line.product.id ? null : line.product.id)}
                      className={cn(
                        "flex min-w-0 items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium transition",
                        line.note ? "bg-gold/15 text-[#7A5A22]" : "text-muted hover:bg-forest-900/5"
                      )}
                    >
                      <StickyNote size={11} />
                      <span className="truncate">{line.note || "Catatan"}</span>
                    </button>

                    <div className="flex items-center gap-2.5 rounded-lg border border-forest-900/10 px-1 py-0.5">
                      <button
                        onClick={() => changeQty(line.product.id, -1)}
                        className="grid h-6 w-6 place-items-center rounded-md text-forest-800 transition hover:bg-forest-900/5"
                        aria-label="Kurangi"
                      >
                        <Minus size={12} strokeWidth={2.6} />
                      </button>
                      <span className="num w-4 text-center text-[12px] font-extrabold text-forest-950">
                        {line.qty}
                      </span>
                      <button
                        onClick={() => changeQty(line.product.id, 1)}
                        className="grid h-6 w-6 place-items-center rounded-md text-forest-800 transition hover:bg-forest-900/5"
                        aria-label="Tambah"
                      >
                        <Plus size={12} strokeWidth={2.6} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {noteEditing === line.product.id && (
                <div className="mt-2 rounded-lg bg-sand/50 p-2 animate-rise">
                  <input
                    autoFocus
                    value={line.note}
                    onChange={(event) => setNote(line.product.id, event.target.value.slice(0, 140))}
                    placeholder="mis. tanpa sawi, ekstra ayam"
                    className="input h-9 bg-white text-[11.5px]"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {QUICK_NOTES.map((note) => (
                      <button
                        key={note}
                        onClick={() => setNote(line.product.id, note)}
                        className="rounded-md bg-white px-1.5 py-1 text-[10px] font-medium text-forest-800 ring-1 ring-forest-900/10 transition hover:bg-forest-50"
                      >
                        {note}
                      </button>
                    ))}
                    <button
                      onClick={() => setNoteEditing(null)}
                      className="ml-auto rounded-md bg-forest-700 px-2 py-1 text-[10px] font-bold text-cream"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="shrink-0 border-t border-forest-900/[0.08] bg-white px-4 pb-4 pt-3">
        <textarea
          value={orderNote}
          onChange={(event) => setOrderNote(event.target.value.slice(0, 280))}
          rows={1}
          placeholder="Catatan pesanan (opsional)…"
          className="input mb-3 h-9 resize-none py-1.5 text-[11.5px]"
        />

        <div className="flex items-center justify-between text-[12px] text-muted">
          <span>Subtotal</span>
          <span className="num font-semibold text-forest-900">{formatIDR(subtotal)}</span>
        </div>

        <div className="mt-1.5 flex items-end justify-between">
          <span className="text-[12px] font-semibold text-forest-900">Total</span>
          <span className="num text-[24px] font-extrabold leading-none tracking-tight text-forest-950">
            {formatIDR(total)}
          </span>
        </div>

        <button
          onClick={onPay}
          disabled={lines.length === 0}
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest-700 text-[14.5px] font-bold text-cream shadow-soft transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:bg-forest-700/35"
        >
          Bayar {lines.length > 0 && <span className="num">· {formatIDR(total)}</span>}
        </button>
      </div>
    </>
  );
}
