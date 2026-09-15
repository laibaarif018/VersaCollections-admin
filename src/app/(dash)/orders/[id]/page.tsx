import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, PageTitle, Panel, Td, Th } from "@/components/ui";
import { OrderStatusControl } from "@/components/OrderStatusControl";
import { OrderPaymentControl } from "@/components/OrderPaymentControl";
import { OrderEmails } from "@/components/OrderEmails";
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
      <Link href="/orders" className="mb-6 inline-block text-[0.7rem] uppercase tracking-[0.18em] text-ash hover:text-ink">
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
              <tr className="border-b border-line">
                <Th>Piece</Th>
                <Th className="text-right">Unit</Th>
                <Th className="text-right">Qty</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={`${order.id}-${index}`} className="border-b border-line">
                  <Td>
                    <span className="text-ink">{item.name}</span>
                    {item.size && <span className="text-ash"> · {item.size}</span>}
                  </Td>
                  <Td className="text-right text-stone">{formatPrice(item.unitPrice, order.currency)}</Td>
                  <Td className="text-right text-stone">{item.quantity}</Td>
                  <Td className="text-right text-ink">{formatPrice(item.lineTotal, order.currency)}</Td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <Td className="text-ash" />
                <Td className="text-ash" />
                <Td className="text-right text-ash">Subtotal — due on delivery</Td>
                <Td className="text-right text-ink">{formatPrice(order.subtotal, order.currency)}</Td>
              </tr>
              <tr>
                <Td className="text-ash" />
                <Td className="text-ash" />
                <Td className="text-right text-ash">Delivery — paid in advance</Td>
                <Td className="text-right text-ink">
                  {order.shipping === 0 ? "Free" : formatPrice(order.shipping, order.currency)}
                </Td>
              </tr>
              <tr className="border-t border-line">
                <Td className="text-ash" />
                <Td className="text-ash" />
                <Td className="text-right text-[0.68rem] uppercase tracking-[0.18em] text-stone">Total</Td>
                <Td className="text-right font-display text-xl text-ink">
                  {formatPrice(order.total, order.currency)}
                </Td>
              </tr>
            </tfoot>
          </table>
        </Panel>

        <div className="space-y-6">
          {/* Above Status on purpose: the charge has to be reconciled before
              the confirm button will do anything. */}
          <Panel className="px-6 py-7">
            <h2 className="text-xl text-ink">Delivery charge</h2>
            <div className="mt-6">
              <OrderPaymentControl
                orderId={order.id}
                amount={order.shipping}
                currency={order.currency}
                paid={order.deliveryPaid}
                paidAt={order.deliveryPaidAt}
                reference={order.paymentReference}
              />
            </div>
          </Panel>

          <Panel className="px-6 py-7">
            <h2 className="text-xl text-ink">Status</h2>
            <div className="mt-6">
              <OrderStatusControl
                orderId={order.id}
                status={order.status}
                courier={order.courier}
                trackingNumber={order.trackingNumber}
              />
            </div>
          </Panel>

          <Panel className="px-6 py-7">
            <h2 className="text-xl text-ink">Emails</h2>
            <p className="mt-2 text-[0.82rem] text-ash">Sent to {order.email}.</p>
            <div className="mt-6">
              <OrderEmails
                orderId={order.id}
                emails={order.emails ?? []}
                reminderApplicable={order.shipping > 0 && !order.deliveryPaid}
              />
            </div>
          </Panel>

          <Panel className="px-6 py-7">
            <h2 className="text-xl text-ink">Delivery</h2>
            <address className="mt-5 not-italic leading-relaxed text-stone">
              <span className="block text-ink">{address.fullName}</span>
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
            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-[0.88rem]">
              <div>
                <dt className="eyebrow">Email</dt>
                <dd className="mt-1 break-words text-ink">{order.email}</dd>
              </div>
              {order.phone && (
                <div>
                  <dt className="eyebrow">Telephone</dt>
                  <dd className="mt-1 text-ink">{order.phone}</dd>
                </div>
              )}
              {order.note && (
                <div>
                  <dt className="eyebrow">Note</dt>
                  <dd className="mt-1 text-ink">{order.note}</dd>
                </div>
              )}
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
