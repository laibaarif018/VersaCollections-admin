import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, PageTitle, Panel, Td, Th } from "@/components/ui";
import { OrderStatusControl } from "@/components/OrderStatusControl";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatOrderStatus, formatPrice } from "@/lib/format";
import { statusTone } from "@/lib/order-status";
import type { Order } from "@/types/api";

export const metadata = { title: "Order" };

export default async function OrderDetailPage({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;

  let order: Order;
  try {
    order = await api.get<Order>(`/orders/${id}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const address = order.shippingAddress;

  return (
    <>
      <Link href="/orders" className="mb-6 inline-block text-[0.7rem] uppercase tracking-[0.18em] text-ash hover:text-bone">
        ← All orders
      </Link>

      <PageTitle
        title={order.orderNumber}
        subtitle={`Placed ${formatDate(order.createdAt)}`}
        action={<Badge tone={statusTone(order.status)}>{formatOrderStatus(order.status)}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel className="table-scroll h-fit">
          <table className="w-full min-w-[32rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-white/10">
                <Th>Piece</Th>
                <Th className="text-right">Unit</Th>
                <Th className="text-right">Qty</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={`${order.id}-${index}`} className="border-b border-white/6">
                  <Td>
                    <span className="text-bone">{item.name}</span>
                    {item.size && <span className="text-ash"> · {item.size}</span>}
                  </Td>
                  <Td className="text-right text-muted">{formatPrice(item.unitPrice, order.currency)}</Td>
                  <Td className="text-right text-muted">{item.quantity}</Td>
                  <Td className="text-right text-bone">{formatPrice(item.lineTotal, order.currency)}</Td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <Td className="text-ash" />
                <Td className="text-ash" />
                <Td className="text-right text-ash">Subtotal</Td>
                <Td className="text-right text-bone">{formatPrice(order.subtotal, order.currency)}</Td>
              </tr>
              <tr>
                <Td className="text-ash" />
                <Td className="text-ash" />
                <Td className="text-right text-ash">Delivery</Td>
                <Td className="text-right text-bone">
                  {order.shipping === 0 ? "Complimentary" : formatPrice(order.shipping, order.currency)}
                </Td>
              </tr>
              <tr className="border-t border-white/10">
                <Td className="text-ash" />
                <Td className="text-ash" />
                <Td className="text-right text-[0.68rem] uppercase tracking-[0.18em] text-muted">Total</Td>
                <Td className="text-right font-display text-xl text-bone">
                  {formatPrice(order.total, order.currency)}
                </Td>
              </tr>
            </tfoot>
          </table>
        </Panel>

        <div className="space-y-6">
          <Panel className="px-6 py-7">
            <h2 className="text-xl text-bone">Status</h2>
            <div className="mt-6">
              <OrderStatusControl orderId={order.id} status={order.status} />
            </div>
          </Panel>

          <Panel className="px-6 py-7">
            <h2 className="text-xl text-bone">Delivery</h2>
            <address className="mt-5 not-italic leading-relaxed text-muted">
              <span className="block text-bone">{address.fullName}</span>
              {address.line1}
              {address.line2 && <><br />{address.line2}</>}
              <br />
              {address.city}
              {address.region && `, ${address.region}`}
              <br />
              {address.postalCode}
              <br />
              {address.country}
            </address>
            <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-[0.88rem]">
              <div>
                <dt className="eyebrow">Email</dt>
                <dd className="mt-1 break-words text-bone">{order.email}</dd>
              </div>
              {order.phone && (
                <div>
                  <dt className="eyebrow">Telephone</dt>
                  <dd className="mt-1 text-bone">{order.phone}</dd>
                </div>
              )}
              {order.note && (
                <div>
                  <dt className="eyebrow">Note</dt>
                  <dd className="mt-1 text-bone">{order.note}</dd>
                </div>
              )}
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
