import { NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE, backendUrl, clearSessionCookies, isSameOrigin, jsonError } from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError("Origen no permitido", 403);

  // Se invalida la sesión en el backend; si falla, igual se borran las cookies.
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    try {
      await fetch(backendUrl("auth/logout"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });
    } catch {
      // Backend caído: la sesión vencerá sola en el backend.
    }
  }

  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response);
  return response;
}
