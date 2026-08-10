import { PageTitle } from "@/components/ui";
import { CategoryManager } from "@/components/CategoryManager";
import { api } from "@/lib/api";
import type { Category } from "@/types/api";

export const metadata = { title: "Collections" };

export default async function CategoriesPage() {
  const categories = await api.get<Category[]>("/categories").catch(() => []);

  return (
    <>
      <PageTitle
        title="Collections"
        subtitle="The four disciplines the catalogue is organised by."
      />
      <CategoryManager categories={categories} />
    </>
  );
}
