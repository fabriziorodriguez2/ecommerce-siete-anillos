import { NextResponse, type NextRequest } from "next/server";

import { getSessionCookieName } from "@/modules/auth/session-token";

function proxy(request: NextRequest) {
  const isLogin = request.nextUrl.pathname === "/admin/login";
  const hasSessionCookie = request.cookies.has(getSessionCookieName());

  if (!isLogin && !hasSessionCookie) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };

export { proxy };
