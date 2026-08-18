import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { DeleteProductButton } from "@/components/DeleteProductButton";
import { StatusSelect } from "@/components/StatusSelect";
import { api } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import type { CategoryNode, Paginated, Product, ProductStatus } from "@/types/api";

export const metadata = { title: "Products" };

const EMPTY: Paginated<Product> = { items: [], total: 0, page: 1, limit: 60, pages: 1 };

const STATUSES: { value: ProductStatus | ""; label: string }[] = [
  { value: "", label: "Any" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
];

/** The API caps `search` at 120 characters and 400s on a longer one. */
const MAX_SEARCH = 120;

/** The three filters compose, so every link carries the other two along. */
interface Filters {
  category: string;
  status: string;
  search: string;
}

function hrefWith(current: Filters, patch: Partial<Filters>): string {
  const next = { ...current, ...patch };
  const query = new URLSearchParams();
  if (next.category) query.set("category", next.category);
  if (next.status) query.set("status", next.status);
  if (next.search) query.set("search", next.search);
  const qs = query.toString();
  return qs ? `/products?${qs}` : "/products";
}

/** A repeated param arrives as an array; take the scalar case or nothing. */
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const params = await searchParams;
  const requested = one(params.category);
  const search = one(params.search).trim().slice(0, MAX_SEARCH);
  const rawStatus = one(params.status);
  // Anything not on the list is treated as no filter rather than passed on —
  // the API rejects an unknown status outright.
  const status = STATUSES.some((s) => s.value !== "" && s.value === rawStatus) ? rawStatus : "";

  // The tree drives the filter bar, so the two levels of pills mirror the two
  // levels of collections exactly — no second list to keep in step.
  const tree = await api.get<CategoryNode[]>("/categories/tree").catch(() => []);

  // Resolve the slug against the tree. A subcategory keeps its parent lit, and
  // a slug that matches nothing is dropped rather than sent on — the API 404s
  // on an unknown slug, which would empty the table for a typo in the URL.
  const collection =
    tree.find((node) => node.slug === requested) ??
    tree.find((node) => node.children.some((child) => child.slug === requested));
  const subcategory = collection?.children.find((child) => child.slug === requested);
  const category = collection ? requested : "";

  const filters: Filters = { category, status, search };
  const filtered = Boolean(category || status || search);

  // The admin token makes this include drafts and archived items. Filtering by
  // a collection includes everything beneath it, so "Women" covers its
  // subcategories too.
  const query = new URLSearchParams({ limit: "60", sort: "name-asc" });
  if (category) query.set("category", category);
  if (status) query.set("status", status);
  if (search) query.set("search", search);

  const products = await api
    .get<Paginated<Product>>(`/products?${query.toString()}`)
    .catch(() => EMPTY);

  const where = subcategory?.name ?? collection?.name ?? "";
  const count = `${products.total} ${products.total === 1 ? "piece" : "pieces"}`;
  const subtitle = filtered
    ? [count, where && `in ${where}`, status && `— ${status}`, search && `matching “${search}”`]
        .filter(Boolean)
        .join(" ")
    : `${count} in the catalogue.`;

  return (
    <>
      <PageTitle
        title="Products"
        subtitle={subtitle}
        action={
          <Link
            href="/products/new"
            className="inline-flex min-h-11 items-center bg-gold px-5 text-[0.72rem] uppercase tracking-[0.18em] text-ink transition-colors hover:bg-gold-deep"
          >
            New product
          </Link>
        }
      />

      <div className="mb-7 space-y-3">
        {/* A plain GET form: no JavaScript, and the result is a real URL. The
            other two filters ride along as hidden fields so searching does not
            silently drop the collection you were looking at. */}
        <form action="/products" method="get" className="flex flex-wrap items-center gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <input
            type="search"
            name="search"
            defaultValue={search}
            maxLength={MAX_SEARCH}
            placeholder="Search name, description or line"
            aria-label="Search products"
            className="field h-11 w-full sm:w-80"
          />
          {/* Carries the status itself, so no hidden field for it. */}
          <StatusSelect value={status} options={STATUSES} />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center border border-black/12 px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ink transition-colors hover:border-gold hover:text-gold-deep"
          >
            Search
          </button>
          {filtered && (
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center px-2 text-[0.68rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
            >
              Clear all
            </Link>
          )}
        </form>

        {tree.length > 0 && (
          <>
            <nav aria-label="Filter by collection" className="flex flex-wrap gap-2">
              <FilterPill href={hrefWith(filters, { category: "" })} active={!collection}>
                All
              </FilterPill>
              {tree.map((node) => (
                <FilterPill
                  key={node.id}
                  href={hrefWith(filters, { category: node.slug })}
                  active={collection?.id === node.id}
                >
                  {node.name}
                </FilterPill>
              ))}
            </nav>

            {/* Only once a collection is chosen — otherwise every subcategory in
                the shop would sit here competing with its parent. */}
            {collection && collection.children.length > 0 && (
              <nav
                aria-label={`Filter within ${collection.name}`}
                className="flex flex-wrap items-center gap-2 border-l border-black/10 pl-3"
              >
                <FilterPill
                  href={hrefWith(filters, { category: collection.slug })}
                  active={!subcategory}
                  small
                >
                  All of {collection.name}
                </FilterPill>
                {collection.children.map((child) => (
                  <FilterPill
                    key={child.id}
                    href={hrefWith(filters, { category: child.slug })}
                    active={subcategory?.id === child.id}
                    small
                  >
                    {child.name}
                  </FilterPill>
                ))}
              </nav>
            )}
          </>
        )}

      </div>

      {products.items.length === 0 ? (
        <EmptyState
          message={
            filtered
              ? "Nothing matches these filters."
              : "No products yet. Create the first one, or run `npm run seed` in the API."
          }
        />
      ) : (
        <Panel className="table-scroll">
          <table className="w-full min-w-[54rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-line">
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
                <tr key={product.id} className="border-b border-line last:border-0">
                  <Td>
                    <Link href={`/products/${product.id}`} className="text-ink hover:text-gold-deep">
                      {product.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {product.isFeatured && <Badge tone="gold">Featured</Badge>}
                    </div>
                  </Td>
                  <Td className="text-stone">{product.category?.name ?? "—"}</Td>
                  <Td className="text-stone">{product.line || "—"}</Td>
                  <Td className="text-right text-ink">{formatPrice(product.price, product.currency)}</Td>
                  <Td className="text-right">
                    <span className={product.stock === 0 ? "text-danger" : product.stock <= 5 ? "text-warn" : "text-ink"}>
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
                        className="text-[0.7rem] uppercase tracking-[0.16em] text-gold hover:text-ink"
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

/** Links, not a select — the filter stays server-rendered and shareable. */
function FilterPill({
  href,
  active,
  small = false,
  children,
}: {
  href: string;
  active: boolean;
  small?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={
        "inline-flex items-center border tracking-[0.16em] uppercase transition-colors " +
        (small ? "min-h-9 px-3 text-[0.63rem] " : "min-h-11 px-4 text-[0.68rem] ") +
        (active
          ? "border-gold text-gold"
          : "border-black/12 text-stone hover:border-black/25 hover:text-ink")
      }
    >
      {children}
    </Link>
  );
}
