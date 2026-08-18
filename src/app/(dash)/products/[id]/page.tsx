import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { ProductForm } from "@/components/ProductForm";
import { api, ApiError } from "@/lib/api";
import type { CategoryNode, Product } from "@/types/api";

export const metadata = { title: "Edit Product" };

export default async function EditProductPage({ params }: PageProps<"/products/[id]">) {
  const { id } = await params;

  let product: Product;
  try {
    // by-id is the admin lookup — it returns drafts and archived pieces too.
    product = await api.get<Product>(`/products/by-id/${id}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const categories = await api.get<CategoryNode[]>("/categories/tree").catch(() => []);

  return (
    <>
      <PageTitle title={product.name} subtitle={`/${product.slug}`} />
      <ProductForm categories={categories} product={product} />
    </>
  );
}
