/**
 * The API speaks in integer minor units (paisa). Every price shown to a shopper
 * passes through here — never divide by 100 inline.
 *
 * `narrowSymbol` is what renders "Rs 4,500" rather than "PKR 4,500"; whole
 * rupee amounts drop the paisa, because nothing here is priced to the paisa.
 */
export function formatPrice(minorUnits: number, currency = "PKR"): string {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: minorUnits % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(minorUnits / 100);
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
