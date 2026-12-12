import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublicAdminRoute =
    pathname === "/login" ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt";

  if (!isPublicAdminRoute) {
    const hasAdminCookie = req.cookies.has("skym_admin_session");
    let authenticated = false;

    if (hasAdminCookie) {
      try {
        const apiUrl = process.env.API_INTERNAL_URL || "http://127.0.0.1:4000";
        const res = await fetch(`${apiUrl}/api/v1/admin/auth/me`, {
          headers: { cookie: req.headers.get("cookie") || "" },
          cache: "no-store",
        });
        authenticated = res.ok;
      } catch {
        authenticated = false;
      }
    }

    if (!authenticated) {
      const hasCustomerCookie = req.cookies.has("skym_web_session");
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
  }

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/", "/((?!_next/static|_next/image).*)"],
};
