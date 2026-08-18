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

/**
 * Multipart upload. Deliberately does NOT reuse `request`: that sets
 * `Content-Type: application/json`, and a `FormData` body must be sent with no
 * Content-Type at all so the browser can add its own multipart boundary.
 */
async function upload<T>(
  path: string,
  file: File,
  fields: Record<string, string> = {},
): Promise<T> {
  const data = new FormData();
  data.append("file", file);
  // Extra multipart fields — `purpose` tells the API which folder to file into.
  for (const [key, value] of Object.entries(fields)) data.append(key, value);

  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    credentials: "include",
    body: data,
  });

  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const raw = (payload as { message?: string | string[] })?.message;
    const message = Array.isArray(raw) ? raw.join(". ") : (raw ?? "Upload failed.");
    throw new ClientApiError(response.status, message);
  }

  return payload as T;
}

export const clientApi = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload,
};

export { API_URL as CLIENT_API_URL };
