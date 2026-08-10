import { PageTitle } from "@/components/ui";
import { ProductForm } from "@/components/ProductForm";
import { api } from "@/lib/api";
import type { Category } from "@/types/api";

export const metadata = { title: "New Product" };

export default async function NewProductPage() {
  const categories = await api.get<Category[]>("/categories").catch(() => []);

  return (
    <>
      <PageTitle title="New product" subtitle="It stays a draft until you publish it." />
      <ProductForm categories={categories} />
    </>
  );
}
