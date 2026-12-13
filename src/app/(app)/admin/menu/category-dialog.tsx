"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { deleteCategory, saveCategory } from "@/actions/menu";
import { useToast } from "@/components/toast";
import type { Category } from "@/lib/types";

export function CategoryDialog({
  open,
  categories,
  onClose,
  onChanged,
}: {
  open: boolean;
  categories: Category[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [rows, setRows] = useState<Category[]>(categories);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRows(categories);
      setNewName("");
      setConfirmDelete(null);
    }
  }, [open, categories]);

  if (!open) return null;

  const update = (id: string, patch: Partial<Category>) =>
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const persist = async (row: Category) => {
    setBusy(row.id);
    const result = await saveCategory({
      id: row.id,
      name: row.name.trim(),
      sort_order: row.sort_order,
      is_active: row.is_active,
    });
    setBusy(null);
    if (!result.ok) return toast(result.error ?? "Gagal menyimpan.", "error");
    toast("Kategori diperbarui.", "success");
    onChanged();
  };

  const add = async () => {
    if (newName.trim().length < 2) return toast("Nama kategori minimal 2 karakter.", "error");
    setBusy("new");
    const result = await saveCategory({ name: newName.trim(), sort_order: rows.length + 1, is_active: true });
    setBusy(null);
    if (!result.ok) return toast(result.error ?? "Gagal menambah kategori.", "error");
    setNewName("");
    toast("Kategori ditambahkan.", "success");
    onChanged();
  };

  const remove = async (id: string) => {
    setBusy(id);
    const result = await deleteCategory(id);
    setBusy(null);
    setConfirmDelete(null);
    if (!result.ok) return toast(result.error ?? "Gagal menghapus.", "error");
    toast("Kategori dihapus.", "success");
    onChanged();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-cream shadow-2xl animate-rise sm:max-w-[480px] sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-forest-900/[0.08] bg-white px-5 py-3.5">
          <div>
            <p className="label">Kategori</p>
            <h2 className="text-[15px] font-extrabold text-forest-950">Kelola kategori menu</h2>
          </div>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-forest-900/5" aria-label="Tutup">
            <X size={17} />
          </button>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">
          <div className="space-y-1.5">
            {rows.map((row) => (
              <div key={row.id} className="rounded-xl border border-forest-900/[0.08] bg-white p-2">
                <div className="flex items-center gap-2">
                  <input
                    value={row.name}
                    onChange={(event) => update(row.id, { name: event.target.value.slice(0, 40) })}
                    className="input h-9 flex-1 text-[12px]"
                  />
                  <button
                    onClick={() => update(row.id, { is_active: !row.is_active })}
                    className={cn(
                      "h-9 shrink-0 rounded-lg px-2 text-[10px] font-bold transition",
                      row.is_active ? "bg-forest-100 text-forest-700" : "bg-sand text-muted"
                    )}
                    title="Aktif / nonaktif"
                  >
                    {row.is_active ? "Aktif" : "Off"}
                  </button>
                  <button
                    onClick={() => persist(row)}
                    disabled={busy === row.id}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-forest-700 text-cream disabled:opacity-50"
                    aria-label="Simpan kategori"
                  >
                    {busy === row.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={14} />}
                  </button>
                  <button
                    onClick={() => (confirmDelete === row.id ? remove(row.id) : setConfirmDelete(row.id))}
                    className={cn(
                      "grid h-9 shrink-0 place-items-center rounded-lg text-[10px] font-bold transition",
                      confirmDelete === row.id ? "w-14 bg-ember text-white" : "w-9 text-muted/60 hover:bg-ember/10 hover:text-ember"
                    )}
                    aria-label="Hapus kategori"
                  >
                    {confirmDelete === row.id ? "Yakin?" : <Trash2 size={13} />}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-dashed border-forest-900/15 p-2.5">
            <p className="mb-1.5 text-[10.5px] font-semibold text-forest-900">Tambah kategori</p>
            <div className="flex gap-2">
              <input
                value={newName}
                onChange={(event) => setNewName(event.target.value.slice(0, 40))}
                onKeyDown={(event) => event.key === "Enter" && add()}
                placeholder="mis. Paket Hemat"
                className="input h-9 flex-1 text-[12px]"
              />
              <button
                onClick={add}
                disabled={busy === "new"}
                className="flex h-9 items-center gap-1 rounded-lg bg-forest-700 px-3 text-[11px] font-bold text-cream disabled:opacity-50"
              >
                {busy === "new" ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Tambah
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-forest-900/[0.08] bg-white p-4">
          <button onClick={onClose} className="h-11 w-full rounded-xl bg-forest-700 text-[12.5px] font-bold text-cream hover:bg-forest-800">
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
