"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorNote } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";

/**
 * Approving grants the requested tier to the applicant's account if they have
 * one — the API does that, so the panel only has to record the decision.
 */
export function ApplicationReview({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"approved" | "declined" | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function review(status: "approved" | "declined") {
    setBusy(status);
    setError(null);
    try {
      await clientApi.patch(`/membership/applications/${id}`, {
        status,
        reviewNote: note.trim() || undefined,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not record the decision.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="w-full sm:w-64">
      <label htmlFor={`note-${id}`} className="eyebrow mb-2 block">
        Note (optional)
      </label>
      <input
        id={`note-${id}`}
        className="field"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />

      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          disabled={busy !== null}
          onClick={() => review("approved")}
          className="flex-1"
        >
          {busy === "approved" ? "…" : "Approve"}
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={busy !== null}
          onClick={() => review("declined")}
          className="flex-1"
        >
          {busy === "declined" ? "…" : "Decline"}
        </Button>
      </div>

      {error && (
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
    </div>
  );
}
