import Link from "next/link";
import { Badge, EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { DeleteProductButton } from "@/components/DeleteProductButton";
import { api } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import type { Paginated, Product } from "@/types/api";

export const metadata = { title: "Products" };

const EMPTY: Paginated<Product> = { items: [], total: 0, page: 1, limit: 60, pages: 1 };

export default async function ProductsPage() {
  // The admin token makes this include drafts and archived items.
  const products = await api.get<Paginated<Product>>("/products?limit=60&sort=name-asc").catch(() => EMPTY);

  return (
    <>
      <PageTitle
        title="Products"
        subtitle={`${products.total} ${products.total === 1 ? "piece" : "pieces"} in the catalogue.`}
        action={
          <Link
            href="/products/new"
            className="inline-flex min-h-11 items-center bg-gold px-5 text-[0.72rem] uppercase tracking-[0.18em] text-bone transition-colors hover:bg-gold-light hover:text-obsidian"
          >
            New product
          </Link>
        }
      />

      {products.items.length === 0 ? (
        <EmptyState message="No products yet. Create the first one, or run `npm run seed` in the API." />
      ) : (
        <Panel className="table-scroll">
          <table className="w-full min-w-[54rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-white/10">
                <Th>Name</Th>
                <Th>Collection</Th>
                <Th>Line</Th>
                <Th className="text-right">Price</Th>
                <Th className="text-right">Stock</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {products.items.map((product) => (
                <tr key={product.id} className="border-b border-white/6 last:border-0">
                  <Td>
                    <Link href={`/products/${product.id}`} className="text-bone hover:text-gold-light">
                      {product.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {product.isFeatured && <Badge tone="gold">Featured</Badge>}
                      {product.membershipOnly && <Badge tone="gold">Members</Badge>}
                    </div>
                  </Td>
                  <Td className="text-muted">{product.category?.name ?? "—"}</Td>
                  <Td className="text-muted">{product.line || "—"}</Td>
                  <Td className="text-right text-bone">{formatPrice(product.price, product.currency)}</Td>
                  <Td className="text-right">
                    <span className={product.stock === 0 ? "text-danger" : product.stock <= 5 ? "text-warn" : "text-bone"}>
                      {product.stock}
                    </span>
                  </Td>
                  <Td>
                    <Badge tone={product.status === "published" ? "ok" : product.status === "draft" ? "warn" : "neutral"}>
                      {product.status}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-4">
                      <Link
                        href={`/products/${product.id}`}
                        className="text-[0.7rem] uppercase tracking-[0.16em] text-gold-light hover:text-bone"
                      >
                        Edit
                      </Link>
                      <DeleteProductButton id={product.id} name={product.name} />
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </>
  );
}
