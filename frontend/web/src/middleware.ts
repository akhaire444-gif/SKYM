import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/my-enquiries")) {
    const hasCustomerCookie = req.cookies.has("skym_web_session");
    let authenticated = false;

    if (hasCustomerCookie) {
      try {
        const apiUrl = process.env.API_INTERNAL_URL || "http://127.0.0.1:4000";
        const res = await fetch(`${apiUrl}/api/v1/customer/auth/me`, {
          headers: { cookie: req.headers.get("cookie") || "" },
          cache: "no-store",
        });
        authenticated = res.ok;
      } catch {
        authenticated = false;
      }
    }

    if (!authenticated) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("as", "customer");
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/my-enquiries/:path*"],
};
