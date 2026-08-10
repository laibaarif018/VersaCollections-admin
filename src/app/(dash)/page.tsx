import Link from "next/link";
import { Panel, PageTitle, Badge, Th, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatOrderStatus, formatPrice } from "@/lib/format";
import type { Order, Paginated } from "@/types/api";

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  revenue: number;
  currency: string;
  products: number;
  publishedProducts: number;
  categories: number;
  users: number;
  members: number;
  pendingApplications: number;
}

const ZERO: Stats = {
  totalOrders: 0,
  pendingOrders: 0,
  revenue: 0,
  currency: "USD",
  products: 0,
  publishedProducts: 0,
  categories: 0,
  users: 0,
  members: 0,
  pendingApplications: 0,
};

export default async function DashboardPage() {
  const [stats, orders] = await Promise.all([
    api.get<Stats>("/stats").catch(() => ZERO),
    api
      .get<Paginated<Order>>("/orders?limit=6")
      .catch(() => ({ items: [], total: 0, page: 1, limit: 6, pages: 1 }) as Paginated<Order>),
  ]);

  return (
    <>
      <PageTitle title="Dashboard" subtitle="Where the house stands today." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue" value={formatPrice(stats.revenue, stats.currency)} note="Excludes cancelled orders" />
        <Stat label="Orders" value={String(stats.totalOrders)} note={`${stats.pendingOrders} awaiting confirmation`} />
        <Stat label="Products" value={String(stats.products)} note={`${stats.publishedProducts} published`} />
        <Stat label="Members" value={String(stats.members)} note={`${stats.pendingApplications} applications pending`} />
      </div>

      <section className="mt-12">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 className="text-2xl text-bone">Recent orders</h2>
          <Link href="/orders" className="text-[0.7rem] uppercase tracking-[0.18em] text-gold-light hover:text-bone">
            All orders →
          </Link>
        </div>

        {orders.items.length === 0 ? (
          <Panel className="px-6 py-14 text-center text-muted">No orders yet.</Panel>
        ) : (
          <Panel className="table-scroll">
            <table className="w-full min-w-[42rem] text-left text-[0.9rem]">
              <thead>
                <tr className="border-b border-white/10">
                  <Th>Order</Th>
                  <Th>Placed</Th>
                  <Th>Customer</Th>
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
                    <Td>
                      <Badge tone={order.status === "cancelled" ? "danger" : order.status === "pending" ? "warn" : "ok"}>
                        {formatOrderStatus(order.status)}
                      </Badge>
                    </Td>
                    <Td className="text-right text-bone">{formatPrice(order.total, order.currency)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </section>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Panel className="px-6 py-7">
      <p className="eyebrow">{label}</p>
      <p className="mt-3 font-display text-3xl text-bone">{value}</p>
      <p className="mt-2 text-[0.78rem] text-ash">{note}</p>
    </Panel>
  );
}
