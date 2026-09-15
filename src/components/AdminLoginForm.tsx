"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, ErrorNote, Field } from "./ui";
import { PasswordInput } from "./PasswordInput";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type { User } from "@/types/api";

export function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    params.get("error") === "forbidden"
      ? "That account is not an administrator."
      : null,
  );
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const user = await clientApi.post<User>("/auth/login", { email: email.trim(), password });

      // Stop non-admins here rather than letting them bounce off the layout guard.
      if (user.role !== "admin") {
        await clientApi.post("/auth/logout").catch(() => undefined);
        setError("That account is not an administrator.");
        return;
      }

      const next = params.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Sign-in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Field id="admin-email" label="Email">
        <input
          id="admin-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="field"
        />
      </Field>

      <Field id="admin-password" label="Password">
        <PasswordInput
          id="admin-password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>

      {error && <ErrorNote>{error}</ErrorNote>}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
