"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorNote } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import { NEXT_STATUSES } from "@/lib/order-status";
import { formatOrderStatus } from "@/lib/format";
import type { OrderStatus } from "@/types/api";

export function OrderStatusControl({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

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
      await clientApi.patch(`/orders/${orderId}/status`, { status: next });
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not update the order.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {allowed.map((next) => (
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
      ))}

      {status === "confirmed" && (
        <p className="pt-1 text-[0.78rem] text-ash">
          Cancelling returns every line to stock.
        </p>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
