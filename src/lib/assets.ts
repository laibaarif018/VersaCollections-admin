/**
 * Image paths are stored relative (`/uploads/6f1b….webp`) rather than absolute,
 * so moving the API to a new domain does not require rewriting every product
 * document. They are resolved against the asset host at render time instead.
 *
 * Absolute URLs pass through untouched — the seeded catalogue points at an
 * external CDN, and a future move to S3/Cloudinary would too.
 */
const ASSET_BASE = process.env.NEXT_PUBLIC_ASSET_BASE_URL ?? "http://localhost:4000";

export function assetUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${ASSET_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}
