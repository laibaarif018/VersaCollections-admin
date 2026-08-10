"use client";

/**
 * Browser-side API client.
 *
 * Calls go straight to the Nest API with `credentials: "include"`. In dev that
 * is localhost:3000 → localhost:4000: different *origins* (so CORS applies, and
 * the API allows it) but the same *site*, so the `SameSite=Lax` auth cookies are
 * still sent. In production the API sets `SameSite=None; Secure`, which covers
 * a genuinely cross-site deployment.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class ClientApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ClientApiError";
  }
}

/** `body` is widened to `unknown` because we JSON-encode it here, not at the call site. */
type ClientRequestInit = Omit<RequestInit, "body"> & { body?: unknown };

async function request<T>(path: string, init: ClientRequestInit = {}): Promise<T> {
  const { body, headers, ...rest } = init;

  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const raw = (payload as { message?: string | string[] })?.message;
    const message = Array.isArray(raw) ? raw.join(". ") : (raw ?? "Something went wrong.");
    throw new ClientApiError(response.status, message);
  }

  return payload as T;
}

export const clientApi = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

export { API_URL as CLIENT_API_URL };
