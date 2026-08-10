"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { clientApi, ClientApiError } from "@/lib/client-api";

/**
 * Two-step delete rendered inline. Deliberately not `window.confirm` — a native
 * dialog blocks the page, and an inline confirmation is clearer besides.
 */
export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return <span className="text-[0.7rem] text-danger">{error}</span>;
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
      >
        Delete
        <span className="sr-only"> {name}</span>
      </button>
    );
  }

  return (
    <span className="flex items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await clientApi.delete(`/products/${id}`);
            router.refresh();
          } catch (err) {
            setError(err instanceof ClientApiError ? err.message : "Delete failed");
          } finally {
            setBusy(false);
          }
        }}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-danger disabled:opacity-50"
      >
        {busy ? "Deleting…" : "Confirm"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-ash hover:text-bone"
      >
        Cancel
      </button>
    </span>
  );
}
