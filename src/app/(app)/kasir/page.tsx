import { PosClient } from "./pos-client";
import { requireUser } from "@/lib/auth";
import { getCategories, getProducts, getTodaySummary } from "@/lib/queries";
import { TZ } from "@/lib/format";

export const metadata = { title: "Kasir" };

export default async function KasirPage() {
  const user = await requireUser();
  const [categories, products, summary] = await Promise.all([
    getCategories(),
    getProducts(),
    getTodaySummary(),
  ]);

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date());

  return (
    <PosClient
      categories={categories}
      products={products}
      summary={summary}
      cashierName={user.name}
      todayLabel={todayLabel}
    />
  );
}
