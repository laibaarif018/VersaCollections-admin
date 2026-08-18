import { PageTitle } from "@/components/ui";
import { CategoryManager } from "@/components/CategoryManager";
import { api } from "@/lib/api";
import type { CategoryNode } from "@/types/api";

export const metadata = { title: "Collections" };

export default async function CategoriesPage() {
  const tree = await api.get<CategoryNode[]>("/categories/tree").catch(() => []);

  return (
    <>
      <PageTitle
        title="Collections"
        subtitle="Top-level collections and the subcategories beneath them. Add as many of either as the catalogue needs."
      />
      <CategoryManager tree={tree} />
    </>
  );
}
