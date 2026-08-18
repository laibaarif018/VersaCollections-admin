"use client";

import { useState } from "react";
import { Button, ErrorNote, Field, Panel } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type { User } from "@/types/api";

/** Matches the API rule, which is the same one registration uses. */
const MIN_PASSWORD = 8;

const message = (err: unknown, fallback: string) =>
  err instanceof ClientApiError ? err.message : fallback;

export function ProfileForms({ user }: { user: User }) {
  return (
    <div className="space-y-6">
      <Details user={user} />
      <PasswordForm />
    </div>
  );
}

/**
 * Read-only on purpose. Name and email identify the account and email is the
 * sign-in handle, so neither is a field to be edited in passing — changing
 * them is a database task, not a form.
 */
function Details({ user }: { user: User }) {
  return (
    <Panel className="space-y-6 px-6 py-7">
      <div>
        <h2 className="text-xl text-ink">Your details</h2>
        <p className="mt-2 text-[0.82rem] text-ash">
          These cannot be changed from here. Your email is what you sign in with, and it is where
          your password code is sent.
        </p>
      </div>

      <dl className="divide-y divide-black/8 border-y border-black/8">
        <Row label="Name" value={`${user.firstName} ${user.lastName}`} />
        <Row label="Email" value={user.email} />
        <Row label="Role" value={user.role} />
      </dl>
    </Panel>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3 py-4">
      <dt className="eyebrow">{label}</dt>
      <dd className="text-[0.95rem] text-ink">{value}</dd>
    </div>
  );
}

/**
 * Two steps: ask for a code, then use it.
 *
 * The current password is deliberately not accepted as authorisation — someone
 * sitting at an unlocked browser would already have it. The code goes to the
 * address on the account, which is the thing they cannot reach.
 */
function PasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(10);

  const [code, setCode] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);

  async function requestCode() {
    setError(null);
    setSaved(false);
    setSending(true);
    try {
      const result = await clientApi.post<{ to: string; minutes: number }>("/auth/password/code");
      setSentTo(result.to);
      setMinutes(result.minutes);
      setCode("");
    } catch (err) {
      setError(message(err, "Could not send the code."));
    } finally {
      setSending(false);
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (!/^\d{6}$/.test(code.trim())) {
      setError("The code is the six digits from the email.");
      return;
    }
    if (next.length < MIN_PASSWORD) {
      setError(`The new password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (next !== confirm) {
      setError("The two new passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await clientApi.patch<User>("/auth/password", {
        code: code.trim(),
        newPassword: next,
      });
      setSaved(true);
      // The code is spent, so this returns to the first step.
      setSentTo(null);
      setCode("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(message(err, "Could not change your password."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel className="space-y-6 px-6 py-7">
      <div>
        <h2 className="text-xl text-ink">Password</h2>
        <p className="mt-2 text-[0.82rem] text-ash">
          Changing it needs a code emailed to you. You stay signed in here; anywhere else you are
          signed in is signed out.
        </p>
      </div>

      {sentTo === null ? (
        <div className="space-y-5">
          {error && <ErrorNote>{error}</ErrorNote>}
          {saved && <p className="text-[0.85rem] text-ok">Password changed.</p>}
          <Button type="button" onClick={requestCode} disabled={sending}>
            {sending ? "Sending…" : "Email me a code"}
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <p className="border border-ok/45 px-4 py-3 text-[0.85rem] text-ok">
            A six-digit code is on its way to {sentTo}. It works once, for {minutes} minutes.
          </p>

          <Field id="pw-code" label="Code from the email">
            <input
              id="pw-code"
              // `inputMode` brings up the number pad without `type=number`,
              // which would strip a leading zero.
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="field max-w-40 tracking-[0.4em]"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="pw-new" label="New password" hint={`At least ${MIN_PASSWORD} characters.`}>
              <input
                id="pw-new"
                type="password"
                className="field"
                autoComplete="new-password"
                value={next}
                onChange={(event) => setNext(event.target.value)}
              />
            </Field>
            <Field id="pw-confirm" label="Type it again">
              <input
                id="pw-confirm"
                type="password"
                className="field"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </Field>
          </div>

          {error && <ErrorNote>{error}</ErrorNote>}

          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={saving}>
              {saving ? "Changing…" : "Change password"}
            </Button>
            <button
              type="button"
              onClick={requestCode}
              disabled={sending}
              className="min-h-11 text-[0.68rem] uppercase tracking-[0.18em] text-ash transition-colors hover:text-ink disabled:opacity-50"
            >
              {sending ? "Sending…" : "Send a new code"}
            </button>
          </div>
        </form>
      )}
    </Panel>
  );
}
