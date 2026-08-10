import "server-only";
import { cookies } from "next/headers";

/**
 * Server-side API client. Forwards the visitor's auth cookies to the Nest API
 * so server components render the personalised view (member pricing, bag
 * count) without a client round-trip.
 *
 * Client components must not import this (the `server-only` import will fail
 * the build if they try) — they use `lib/client-api.ts` instead.
 */

const API_URL = process.env.API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Seconds to cache. Omit for always-fresh (the default for personalised data). */
  revalidate?: number;
  tags?: string[];
  /**
   * Skip cookie forwarding. Reading cookies opts the whole route out of static
   * rendering, so anonymous catalogue reads set this to stay cacheable.
   */
  anonymous?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, revalidate, tags, headers, anonymous, ...rest } = options;

  let cookieHeader = "";
  if (!anonymous) {
    const cookieStore = await cookies();
    cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...(revalidate === undefined
      ? { cache: "no-store" as const }
      : { next: { revalidate, ...(tags ? { tags } : {}) } }),
  });

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      (payload as { message?: string | string[] })?.message ??
      `Request to ${path} failed`;
    throw new ApiError(
      response.status,
      Array.isArray(message) ? message.join(". ") : message,
    );
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "DELETE" }),
};

/**
 * Anonymous catalogue read that must not take the whole page down if the API
 * is unreachable — the landing page still renders without its product rail.
 * Sends no cookies, so the result is cacheable and the route stays static.
 */
export async function safeGet<T>(path: string, fallback: T, revalidate = 60): Promise<T> {
  try {
    return await api.get<T>(path, { revalidate, tags: ["catalogue"], anonymous: true });
  } catch (error) {
    console.error(`[api] ${path} failed:`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

export { API_URL };
