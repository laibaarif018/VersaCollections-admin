import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatOrderStatus, formatPrice } from "@/lib/format";
import { statusTone } from "@/lib/order-status";
import type { Order, Paginated, User } from "@/types/api";

export const metadata = { title: "Customer" };

const EMPTY_ORDERS: Paginated<Order> = { items: [], total: 0, page: 1, limit: 50, pages: 1 };

export default async function CustomerDetailPage({ params }: PageProps<"/customers/[id]">) {
  const { id } = await params;

  let customer: User;
  try {
    customer = await api.get<User>(`/users/${id}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const orders = await api
    .get<Paginated<Order>>(`/orders?user=${customer.id}&limit=50`)
    .catch(() => EMPTY_ORDERS);

  const totalSpent = orders.items.reduce((sum, order) => sum + order.total, 0);
  const currency = orders.items[0]?.currency ?? "PKR";

  return (
    <>
      <Link
        href="/customers"
        className="mb-6 inline-block text-[0.7rem] uppercase tracking-[0.18em] text-ash hover:text-ink"
      >
        ← All customers
      </Link>

      <PageTitle
        title={`${customer.firstName} ${customer.lastName}`}
        subtitle={`Joined ${formatDate(customer.createdAt)}`}
      />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        {orders.items.length === 0 ? (
          <EmptyState message="No orders yet." />
        ) : (
          <Panel className="table-scroll h-fit">
            <table className="w-full min-w-[32rem] text-left text-[0.9rem]">
              <thead>
                <tr className="border-b border-line">
                  <Th>Order</Th>
                  <Th>Placed</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Total</Th>
                </tr>
              </thead>
              <tbody>
                {orders.items.map((order) => (
                  <tr key={order.id} className="border-b border-line last:border-0">
                    <Td>
                      <Link href={`/orders/${order.id}`} className="text-ink hover:text-gold-deep">
                        {order.orderNumber}
                      </Link>
                    </Td>
                    <Td className="text-stone">{formatDate(order.createdAt)}</Td>
                    <Td>
                      <Badge tone={statusTone(order.status)}>{formatOrderStatus(order.status)}</Badge>
                    </Td>
                    <Td className="text-right text-ink">{formatPrice(order.total, order.currency)}</Td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-line">
                  <Td className="text-ash" />
                  <Td className="text-ash" />
                  <Td className="text-right text-[0.68rem] uppercase tracking-[0.18em] text-stone">
                    Total across {orders.items.length === 1 ? "this order" : `these ${orders.items.length} orders`}
                  </Td>
                  <Td className="text-right font-display text-xl text-ink">
                    {formatPrice(totalSpent, currency)}
                  </Td>
                </tr>
              </tfoot>
            </table>
          </Panel>
        )}

        <div className="space-y-6">
          <Panel className="px-6 py-7">
            <h2 className="text-xl text-ink">Contact</h2>
            <dl className="mt-5 space-y-3 text-[0.9rem]">
              <div>
                <dt className="eyebrow">Email</dt>
                <dd className="mt-1 text-stone">{customer.email}</dd>
              </div>
            </dl>
          </Panel>

          {customer.addresses.length > 0 && (
            <Panel className="px-6 py-7">
              <h2 className="text-xl text-ink">
                {customer.addresses.length === 1 ? "Address" : "Addresses"}
              </h2>
              <div className="mt-5 space-y-5">
                {customer.addresses.map((address, index) => (
                  <address key={index} className="not-italic leading-relaxed text-stone">
                    {address.line1}
                    {address.line2 && (
                      <>
                        <br />
                        {address.line2}
                      </>
                    )}
                    <br />
                    {address.city}
                    {address.region && `, ${address.region}`}
                    <br />
                    {address.postalCode}
                    <br />
                    {address.country}
                  </address>
                ))}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
