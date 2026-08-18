"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorNote, Field } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import { NEXT_STATUSES } from "@/lib/order-status";
import { formatOrderStatus } from "@/lib/format";
import type { OrderStatus } from "@/types/api";

export function OrderStatusControl({
  orderId,
  status,
  courier,
  trackingNumber,
}: {
  orderId: string;
  status: OrderStatus;
  courier: string;
  trackingNumber: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Dispatch is the one transition that collects something, so it opens a
  // short form rather than firing on the first click.
  const [dispatching, setDispatching] = useState(false);
  const [dispatch, setDispatch] = useState({ courier, trackingNumber });

  const allowed = NEXT_STATUSES[status];

  if (allowed.length === 0) {
    return (
      <p className="text-[0.88rem] text-stone">
        This order is {formatOrderStatus(status).toLowerCase()}. No further changes are possible.
      </p>
    );
  }

  async function move(next: OrderStatus) {
    setBusy(next);
    setError(null);
    try {
      await clientApi.patch(`/orders/${orderId}/status`, {
        status: next,
        ...(next === "shipped"
          ? { courier: dispatch.courier.trim(), trackingNumber: dispatch.trackingNumber.trim() }
          : {}),
      });
      setDispatching(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not update the order.");
    } finally {
      setBusy(null);
    }
  }

  if (dispatching) {
    return (
      <div className="space-y-5">
        <p className="text-[0.85rem] leading-relaxed text-stone">
          These go straight into the customer&apos;s dispatch email. Leave them blank for a
          hand-delivered parcel — the email simply omits them.
        </p>

        <Field id="d-courier" label="Courier" hint="TCS, Leopards, M&P, Trax…">
          <input
            id="d-courier"
            className="field"
            value={dispatch.courier}
            onChange={(e) => setDispatch({ ...dispatch, courier: e.target.value })}
          />
        </Field>

        <Field id="d-tracking" label="Tracking number">
          <input
            id="d-tracking"
            className="field"
            value={dispatch.trackingNumber}
            onChange={(e) => setDispatch({ ...dispatch, trackingNumber: e.target.value })}
          />
        </Field>

        <div className="flex gap-3">
          <Button
            type="button"
            disabled={busy !== null}
            onClick={() => move("shipped")}
            className="flex-1"
          >
            {busy ? "Sending…" : "Dispatch and email"}
          </Button>
          <Button type="button" variant="secondary" onClick={() => setDispatching(false)}>
            Cancel
          </Button>
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {allowed.map((next) =>
        next === "shipped" ? (
          <Button key={next} type="button" onClick={() => setDispatching(true)} className="w-full">
            Mark dispatched…
          </Button>
        ) : (
          <Button
            key={next}
            type="button"
            variant={next === "cancelled" ? "danger" : "primary"}
            disabled={busy !== null}
            onClick={() => move(next)}
            className="w-full"
          >
            {busy === next ? "Updating…" : `Mark ${formatOrderStatus(next).toLowerCase()}`}
          </Button>
        ),
      )}

      {status === "confirmed" && (
        <p className="pt-1 text-[0.78rem] text-ash">Cancelling returns every line to stock.</p>
      )}
      {(status === "pending" || status === "confirmed") && (
        <p className="pt-1 text-[0.78rem] text-ash">
          {status === "pending"
            ? "Confirming emails the customer that their order is accepted."
            : "Dispatching emails the customer their courier and tracking number."}
        </p>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
