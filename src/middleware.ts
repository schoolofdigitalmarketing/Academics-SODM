import { NextResponse, type NextRequest } from "next/server";

/**
 * Coarse gate only: bounce anyone with no session cookie to /login so signed-out
 * visitors never render an app shell. This is a UX guard, NOT the security
 * boundary — the cookie is not validated here (middleware runs on the edge with
 * no database access). Every server action and page re-checks the real session
 * and the caller's permissions via src/lib/auth.ts and src/lib/rbac.ts.
 */
export function middleware(request: NextRequest) {
  const cookieName = process.env.SESSION_COOKIE_NAME || "sodm_session";
  const hasSession = Boolean(request.cookies.get(cookieName)?.value);

  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/events/:path*",
    "/achievements/:path*",
    "/faculty-achievements/:path*",
    "/batches/:path*",
    "/students/:path*",
    "/mentorship/:path*",
    "/academics/:path*",
    "/timetable/:path*",
    "/placements/:path*",
    "/alumni/:path*",
    "/special-care/:path*",
    "/users/:path*",
    "/reports/:path*",
  ],
};
