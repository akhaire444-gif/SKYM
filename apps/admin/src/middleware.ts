import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublicAdminRoute =
    pathname === "/login" ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt";

  const hasAdminCookie =
    req.cookies.has("skym_admin_session") ||
    req.cookies.has("__Secure-skym_admin_session");

  if (!isPublicAdminRoute && !hasAdminCookie) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        {
          status: 401,
          headers: { "X-Robots-Tag": "noindex, nofollow" },
        }
      );
    }

    const hasCustomerCookie =
      req.cookies.has("skym_web_session") ||
      req.cookies.has("__Secure-skym_web_session");

    // Redirect back to the single-origin web /login?as=admin page outside basePath
    const publicHost =
      req.headers.get("x-forwarded-host") ||
      req.headers.get("host") ||
      req.nextUrl.host;
    const publicProto = req.headers.get("x-forwarded-proto") || "http";
    const loginUrl = new URL("/login", `${publicProto}://${publicHost}`);
    loginUrl.searchParams.set("as", "admin");
    if (hasCustomerCookie) {
      loginUrl.searchParams.set("notice", "admin-required");
    }
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow");
    return redirectRes;
  }

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/", "/((?!_next/static|_next/image).*)"],
};
