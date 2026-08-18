"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorNote, Field, Panel } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type { User } from "@/types/api";

type ErrorKey = "firstName" | "lastName" | "email" | "password" | "confirm";
type Errors = Partial<Record<ErrorKey, string>>;

const BLANK = { firstName: "", lastName: "", email: "", password: "", confirm: "" };

/** Matches the API rule, which is the same one the register endpoint uses. */
const MIN_PASSWORD = 8;

/**
 * Creates a second administrator.
 *
 * There is no invitation email — SMTP is optional in this deployment, so the
 * password is set here and handed over out of band. It is shown in clear while
 * typing precisely because it has to be copied somewhere; hiding it would only
 * mean typing it twice into a chat window from memory.
 */
export function AddAdminForm() {
  const router = useRouter();
  const [form, setForm] = useState(BLANK);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setCreated(null);
  };

  function validate(): Errors {
    const next: Errors = {};
    if (!form.firstName.trim()) next.firstName = "Required.";
    if (!form.lastName.trim()) next.lastName = "Required.";
    // Deliberately loose — the API does the real check, and a strict pattern
    // here only rejects addresses that are in fact valid.
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "That does not look like an email address.";
    if (form.password.length < MIN_PASSWORD) {
      next.password = `At least ${MIN_PASSWORD} characters.`;
    }
    if (form.confirm !== form.password) next.confirm = "The two passwords do not match.";
    return next;
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setCreated(null);

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const user = await clientApi.post<User>("/users", {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: "admin",
      });
      setCreated(user);
      setForm(BLANK);
      setErrors({});
      // Brings the new account into the list above without a manual reload.
      router.refresh();
    } catch (err) {
      setFormError(
        err instanceof ClientApiError ? err.message : "Could not create that account.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel className="space-y-6 px-6 py-7">
      <div>
        <h2 className="text-xl text-ink">Add an administrator</h2>
        <p className="mt-2 text-[0.82rem] text-ash">
          They will be able to do everything you can — edit products, see orders and customer
          details, and add further administrators.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="admin-first" label="First name" error={errors.firstName}>
            <input
              id="admin-first"
              className="field"
              autoComplete="off"
              value={form.firstName}
              onChange={(event) => set("firstName", event.target.value)}
            />
          </Field>
          <Field id="admin-last" label="Last name" error={errors.lastName}>
            <input
              id="admin-last"
              className="field"
              autoComplete="off"
              value={form.lastName}
              onChange={(event) => set("lastName", event.target.value)}
            />
          </Field>
        </div>

        <Field
          id="admin-email"
          label="Email"
          hint="This is what they sign in with, so it has to be an address they hold."
          error={errors.email}
        >
          <input
            id="admin-email"
            type="email"
            className="field"
            autoComplete="off"
            value={form.email}
            onChange={(event) => set("email", event.target.value)}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="admin-password"
            label="First password"
            hint={`At least ${MIN_PASSWORD} characters. Send it to them, and ask them to change it.`}
            error={errors.password}
          >
            <input
              id="admin-password"
              type="text"
              className="field"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => set("password", event.target.value)}
            />
          </Field>
          <Field id="admin-confirm" label="Type it again" error={errors.confirm}>
            <input
              id="admin-confirm"
              type="text"
              className="field"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => set("confirm", event.target.value)}
            />
          </Field>
        </div>

        {formError && <ErrorNote>{formError}</ErrorNote>}

        {created && (
          <p className="border border-ok/45 px-4 py-3 text-[0.85rem] text-ok">
            {created.firstName} {created.lastName} can now sign in as {created.email}. Send them the
            password you just set — it is not shown again and cannot be recovered.
          </p>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? "Creating…" : "Create administrator"}
        </Button>
      </form>
    </Panel>
  );
}
