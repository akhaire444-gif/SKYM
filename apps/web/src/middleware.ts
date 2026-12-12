import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/my-enquiries")) {
    const hasCustomerCookie =
      req.cookies.has("skym_web_session") ||
      req.cookies.has("__Secure-skym_web_session");
    if (!hasCustomerCookie) {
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
