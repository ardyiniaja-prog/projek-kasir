import { requireUser } from "@/lib/auth";
import { getCategories, getProducts } from "@/lib/queries";
import { MenuClient } from "./menu-client";

export const metadata = { title: "Menu" };

export default async function MenuPage() {
  await requireUser(["admin"]);
  const [categories, products] = await Promise.all([getCategories(true), getProducts(true)]);
  return <MenuClient categories={categories} products={products} />;
}
