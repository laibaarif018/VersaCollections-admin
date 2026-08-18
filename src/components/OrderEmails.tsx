"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, ErrorNote } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import { formatDate } from "@/lib/format";
import type { OrderEmailKind, SentEmail } from "@/types/api";

/** In the order they happen, which is the order they read best. */
const EMAILS: { kind: OrderEmailKind; label: string; when: string }[] = [
  { kind: "placed", label: "Order placed", when: "Sent automatically at checkout" },
  { kind: "payment-received", label: "Payment received", when: "When you record the transfer" },
  { kind: "confirmed", label: "Order confirmed", when: "When you confirm the order" },
  { kind: "dispatched", label: "Dispatched", when: "When you mark it shipped" },
];

/**
 * What the customer has actually been sent, and a way to send it again.
 *
 * Only successful sends are recorded, so an empty row is a real gap — either
 * that step has not happened yet, or the mail server refused it. Either way
 * resending is the fix, which is why every row offers it.
 */
export function OrderEmails({ orderId, emails }: { orderId: string; emails: SentEmail[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<OrderEmailKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const sentAt = new Map(emails.map((email) => [email.kind, email.sentAt]));

  async function resend(kind: OrderEmailKind, label: string) {
    setBusy(kind);
    setError(null);
    setNote(null);
    try {
      const result = await clientApi.post<{ sent: boolean }>(`/orders/${orderId}/emails/${kind}`);
      setNote(
        result.sent
          ? `"${label}" sent.`
          : `"${label}" could not be sent — check the SMTP settings on the server.`,
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not send the email.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {EMAILS.map((email) => {
          const at = sentAt.get(email.kind);
          return (
            <li key={email.kind} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[0.88rem] text-ink">{email.label}</p>
                <p className="mt-0.5 text-[0.75rem] text-ash">
                  {at ? `Sent ${formatDate(at)}` : email.when}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                {at ? <Badge tone="ok">Sent</Badge> : <Badge tone="neutral">Not sent</Badge>}
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => resend(email.kind, email.label)}
                  className="text-[0.68rem] uppercase tracking-[0.16em] text-gold transition-colors hover:text-ink disabled:opacity-40"
                >
                  {busy === email.kind ? "Sending…" : at ? "Resend" : "Send"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {note && (
        <p className="border-l-2 border-ok bg-ok/8 px-4 py-3 text-[0.85rem] text-ok">{note}</p>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
