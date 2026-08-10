import { NextResponse, type NextRequest } from "next/server";

/**
 * Next 16 renamed the `middleware` file convention to `proxy` — same behaviour,
 * new file and export name.
 *
 * Cheap first gate: bounce anyone with no access cookie straight to /login
 * without paying for a render.
 *
 * This is NOT the authorisation check — a cookie's presence proves nothing, and
 * the docs are explicit that proxy code should not be relied on for shared
 * state. The real check is `requireAdmin()` in the dashboard layout, which asks
 * the API who the caller is and rejects non-admins. Keep both.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/login") return NextResponse.next();

  if (!request.cookies.has("vc_access") && !request.cookies.has("vc_refresh")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
