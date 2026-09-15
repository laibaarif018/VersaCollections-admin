"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type { ReviewStatus } from "@/types/api";

/** Inline row actions, styled like `DeleteProductButton` — no modal, no native confirm. */
export function ReviewModerationControls({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Extract<ReviewStatus, "approved" | "rejected"> | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return <span className="text-[0.7rem] text-danger">{error}</span>;
  }

  async function moderate(status: Extract<ReviewStatus, "approved" | "rejected">) {
    setBusy(status);
    try {
      await clientApi.patch(`/reviews/${id}/status`, { status });
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not update the review");
    } finally {
      setBusy(null);
    }
  }

  return (
    <span className="flex items-center justify-end gap-4">
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => moderate("approved")}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-ok transition-opacity hover:opacity-70 disabled:opacity-50"
      >
        {busy === "approved" ? "Approving…" : "Approve"}
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => moderate("rejected")}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-danger transition-opacity hover:opacity-70 disabled:opacity-50"
      >
        {busy === "rejected" ? "Rejecting…" : "Reject"}
      </button>
    </span>
  );
}
