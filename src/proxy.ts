import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { API_URL } from "@/lib/api";

// Mirrors `versaCollections-be/src/auth/auth.constants.ts` — the two projects
// are separate repositories, so there is no shared package.
const ACCESS_COOKIE = "vc_access";
const REFRESH_COOKIE = "vc_refresh";

/**
 * The access cookie lives 15 minutes; the refresh cookie lives 7 days. Server
 * Components can't set cookies, so without this, a page load more than 15
 * minutes after signing in hits `/auth/me` with an expired access token,
 * `requireAdmin()` (`src/lib/guard.ts`) sees a 401, and bounces an otherwise
 * still-valid session to `/login` — the "refreshing the admin panel logs me
 * out" bug.
 *
 * This runs ahead of every dashboard page: when the access cookie is gone but
 * the refresh cookie is still good, it trades it for a fresh pair before the
 * page ever renders, so a signed-in admin stays signed in for as long as the
 * refresh cookie lasts, not just 15 minutes. `requireAdmin()` still runs as
 * before and is still what actually decides who gets in — this only stops it
 * from seeing a stale 401 that a fresh cookie would have avoided.
 */
export async function proxy(request: NextRequest) {
  if (request.cookies.has(ACCESS_COOKIE) || !request.cookies.has(REFRESH_COOKIE)) {
    return NextResponse.next();
  }

  try {
    const refreshed = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { cookie: request.headers.get("cookie") ?? "" },
    });
    if (!refreshed.ok) return NextResponse.next();

    const setCookies = refreshed.headers.getSetCookie();
    const freshValues = setCookies.map((raw) => {
      const pair = raw.split(";", 1)[0];
      const eq = pair.indexOf("=");
      return [pair.slice(0, eq), pair.slice(eq + 1)] as const;
    });

    // Set-Cookie on the response only reaches the browser in time for its
    // *next* request. Without also patching the Cookie header on *this* one,
    // the page render this proxy is guarding still sees the expired token it
    // just replaced and redirects to /login anyway.
    const requestHeaders = new Headers(request.headers);
    const cookieHeader = request.cookies
      .getAll()
      .filter((c) => c.name !== ACCESS_COOKIE && c.name !== REFRESH_COOKIE)
      .map((c) => `${c.name}=${c.value}`)
      .concat(freshValues.map(([name, value]) => `${name}=${value}`))
      .join("; ");
    requestHeaders.set("cookie", cookieHeader);

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    for (const cookie of setCookies) response.headers.append("set-cookie", cookie);
    return response;
  } catch {
    // An unreachable API here is no worse than not refreshing — the page's
    // own `requireAdmin()` call will hit the same API and handle it.
    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!login|_next/static|_next/image|favicon.ico).*)"],
};
