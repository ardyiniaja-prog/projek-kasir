import type { Product } from "@/lib/types";

export type CartLine = {
  key: string;
  product: Product;
  qty: number;
  note: string;
};

export const QUICK_NOTES = ["Tanpa sawi", "Tidak pedas", "Ekstra ayam", "Tanpa bawang", "Kuah terpisah"];
