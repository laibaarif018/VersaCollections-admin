import Link from "next/link";
import { Badge, EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatOrderStatus, formatPrice } from "@/lib/format";
import type { Order, OrderStatus, Paginated } from "@/types/api";
import { statusTone } from "@/lib/order-status";

export const metadata = { title: "Orders" };

const FILTERS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const EMPTY: Paginated<Order> = { items: [], total: 0, page: 1, limit: 50, pages: 1 };

export default async function OrdersPage({ searchParams }: PageProps<"/orders">) {
  const params = await searchParams;
  const raw = typeof params.status === "string" ? params.status : "all";
  const active = FILTERS.some((f) => f.value === raw) ? raw : "all";

  const query = active === "all" ? "/orders?limit=50" : `/orders?limit=50&status=${active}`;
  const orders = await api.get<Paginated<Order>>(query).catch(() => EMPTY);

  return (
    <>
      <PageTitle title="Orders" subtitle={`${orders.total} matching this filter.`} />

      <nav aria-label="Filter by status" className="mb-7 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={filter.value === "all" ? "/orders" : `/orders?status=${filter.value}`}
            aria-current={active === filter.value ? "true" : undefined}
            className={
              "inline-flex min-h-11 items-center border px-4 text-[0.68rem] uppercase tracking-[0.16em] transition-colors " +
              (active === filter.value
                ? "border-gold-light text-gold-light"
                : "border-white/15 text-muted hover:border-white/35 hover:text-bone")
            }
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {orders.items.length === 0 ? (
        <EmptyState message="No orders match this filter." />
      ) : (
        <Panel className="table-scroll">
          <table className="w-full min-w-[48rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-white/10">
                <Th>Order</Th>
                <Th>Placed</Th>
                <Th>Customer</Th>
                <Th>Items</Th>
                <Th>Status</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {orders.items.map((order) => (
                <tr key={order.id} className="border-b border-white/6 last:border-0">
                  <Td>
                    <Link href={`/orders/${order.id}`} className="text-bone hover:text-gold-light">
                      {order.orderNumber}
                    </Link>
                  </Td>
                  <Td className="text-muted">{formatDate(order.createdAt)}</Td>
                  <Td className="text-muted">{order.email}</Td>
                  <Td className="text-muted">
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                  </Td>
                  <Td>
                    <Badge tone={statusTone(order.status)}>{formatOrderStatus(order.status)}</Badge>
                  </Td>
                  <Td className="text-right text-bone">{formatPrice(order.total, order.currency)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </>
  );
}
