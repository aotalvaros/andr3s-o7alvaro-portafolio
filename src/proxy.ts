import { NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE, TOKEN_COOKIE } from "@/lib/session";

// Sin ninguna cookie de sesión no tiene sentido cargar el panel: se redirige antes.
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(TOKEN_COOKIE) || request.cookies.has(REFRESH_COOKIE);
  if (!hasSession) return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
