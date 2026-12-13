"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Cetak struk" }: { label?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-forest-900/15 bg-white px-4 text-sm font-semibold text-forest-800 transition hover:bg-forest-50"
    >
      <Printer size={16} /> {label}
    </button>
  );
}
