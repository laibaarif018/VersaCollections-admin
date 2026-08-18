"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, ErrorNote, Field } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import { formatDate, formatPrice } from "@/lib/format";

/**
 * Records the advance delivery-charge payment by hand.
 *
 * There is no gateway and no webhook: the customer transfers the charge and
 * sends a screenshot on WhatsApp, and someone here reconciles it against the
 * account. Until this is marked received the API refuses to confirm the order.
 */
export function OrderPaymentControl({
  orderId,
  amount,
  currency,
  paid,
  paidAt,
  reference,
}: {
  orderId: string;
  amount: number;
  currency: string;
  paid: boolean;
  paidAt: string | null;
  reference: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(reference);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Nothing to collect, so nothing to reconcile — the API skips the gate too.
  if (amount === 0) {
    return (
      <p className="text-[0.88rem] text-stone">
        No delivery charge on this order, so nothing is owed in advance.
      </p>
    );
  }

  async function submit(nextPaid: boolean) {
    setBusy(true);
    setError(null);
    try {
      await clientApi.patch(`/orders/${orderId}/payment`, {
        paid: nextPaid,
        reference: nextPaid ? value.trim() : "",
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not update the payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-2xl text-ink">{formatPrice(amount, currency)}</span>
        <Badge tone={paid ? "ok" : "warn"}>{paid ? "Received" : "Awaiting payment"}</Badge>
      </div>

      {paid ? (
        <>
          <dl className="space-y-3 text-[0.88rem]">
            {paidAt && (
              <div>
                <dt className="eyebrow">Recorded</dt>
                <dd className="mt-1 text-ink">{formatDate(paidAt)}</dd>
              </div>
            )}
            {reference && (
              <div>
                <dt className="eyebrow">Reference</dt>
                <dd className="mt-1 text-ink">{reference}</dd>
              </div>
            )}
          </dl>

          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => submit(false)}
            className="w-full"
          >
            {busy ? "Updating…" : "Mark unpaid"}
          </Button>
        </>
      ) : (
        <>
          <Field id="pay-ref" label="Reference" hint="Optional — the transaction id from the screenshot.">
            <input
              id="pay-ref"
              className="field"
              placeholder="TID 8842190"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </Field>

          <Button type="button" disabled={busy} onClick={() => submit(true)} className="w-full">
            {busy ? "Saving…" : "Mark payment received"}
          </Button>

          <p className="text-[0.78rem] text-ash">
            This order cannot be confirmed until the charge is received.
          </p>
        </>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
