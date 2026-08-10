/**
 * The API speaks in integer minor units. Every price shown to a shopper passes
 * through here — never divide by 100 inline.
 */
export function formatPrice(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

const STATUS_COPY: Record<string, string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  shipped: "In transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function formatOrderStatus(status: string): string {
  return STATUS_COPY[status] ?? status;
}
