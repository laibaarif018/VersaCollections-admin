import type { OrderStatus } from "@/types/api";

/**
 * Mirrors ORDER_STATUS_TRANSITIONS in versaCollections-be. The API is the
 * authority and will reject an illegal move; this only keeps the UI from
 * offering one.
 */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function statusTone(status: OrderStatus) {
  if (status === "cancelled") return "danger" as const;
  if (status === "pending") return "warn" as const;
  if (status === "delivered") return "ok" as const;
  return "gold" as const;
}
