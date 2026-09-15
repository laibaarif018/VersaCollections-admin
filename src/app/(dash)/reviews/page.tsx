import Link from "next/link";
import { Badge, EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { ReviewModerationControls } from "@/components/ReviewModerationControls";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Paginated, Review, ReviewStatus } from "@/types/api";

export const metadata = { title: "Reviews" };

const FILTERS: { value: ReviewStatus | "all"; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const STATUS_TONE: Record<ReviewStatus, "warn" | "ok" | "danger"> = {
  pending: "warn",
  approved: "ok",
  rejected: "danger",
};

const EMPTY: Paginated<Review> = { items: [], total: 0, page: 1, limit: 50, pages: 1 };

export default async function ReviewsPage({ searchParams }: PageProps<"/reviews">) {
  const params = await searchParams;
  const raw = typeof params.status === "string" ? params.status : "pending";
  const active = FILTERS.some((filter) => filter.value === raw) ? raw : "pending";

  const query = active === "all" ? "/reviews?limit=50" : `/reviews?limit=50&status=${active}`;
  const reviews = await api.get<Paginated<Review>>(query).catch(() => EMPTY);

  return (
    <>
      <PageTitle title="Reviews" subtitle={`${reviews.total} matching this filter.`} />

      <nav aria-label="Filter by status" className="mb-7 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={filter.value === "pending" ? "/reviews" : `/reviews?status=${filter.value}`}
            aria-current={active === filter.value ? "true" : undefined}
            className={
              "inline-flex min-h-11 items-center border px-4 text-[0.68rem] uppercase tracking-[0.16em] transition-colors " +
              (active === filter.value
                ? "border-gold text-gold"
                : "border-black/12 text-stone hover:border-black/25 hover:text-ink")
            }
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {reviews.items.length === 0 ? (
        <EmptyState message="No reviews match this filter." />
      ) : (
        <Panel className="table-scroll">
          <table className="w-full min-w-[56rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-line">
                <Th>Product</Th>
                <Th>Customer</Th>
                <Th>Rating</Th>
                <Th>Comment</Th>
                <Th>Submitted</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {reviews.items.map((review) => {
                const product = typeof review.product === "string" ? null : review.product;
                return (
                  <tr key={review.id} className="border-b border-line last:border-0">
                    <Td className="text-ink">
                      {product ? (
                        <Link href={`/products/${product.id}`} className="hover:text-gold-deep">
                          {product.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </Td>
                    <Td className="text-stone">
                      {review.reviewerName}
                      {review.verifiedPurchase && (
                        <span className="ml-2 text-[0.68rem] uppercase tracking-[0.14em] text-gold">
                          Verified
                        </span>
                      )}
                    </Td>
                    <Td>
                      <span className="text-gold" aria-label={`${review.rating} out of 5 stars`}>
                        {"★".repeat(review.rating)}
                        <span className="text-line">{"★".repeat(5 - review.rating)}</span>
                      </span>
                    </Td>
                    <Td className="max-w-xs text-stone">
                      <p className="line-clamp-3">{review.comment || "—"}</p>
                    </Td>
                    <Td className="text-stone">{formatDate(review.createdAt)}</Td>
                    <Td>
                      <Badge tone={STATUS_TONE[review.status]}>{review.status}</Badge>
                    </Td>
                    <Td className="text-right">
                      <ReviewModerationControls id={review.id} />
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      )}
    </>
  );
}
