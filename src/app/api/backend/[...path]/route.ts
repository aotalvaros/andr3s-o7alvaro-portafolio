import { NextRequest, NextResponse } from "next/server";
import {
  REFRESH_COOKIE,
  TOKEN_COOKIE,
  backendUrl,
  clearSessionCookies,
  isSameOrigin,
  jsonError,
  setSessionCookies,
} from "@/lib/session";

// Solo las rutas con sesión que usa el frontend, con sus métodos.
const ALLOWED_ROUTES: Record<string, readonly string[]> = {
  "user/profile": ["GET", "PATCH"],
  "user/password": ["PATCH"],
  "modules/toggle": ["POST"],
};

type Context = { params: Promise<{ path: string[] }> };

async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  const response = await fetch(backendUrl("auth/refresh-token"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const data = (await response.json().catch(() => ({}))) as { token?: unknown };
  return typeof data.token === "string" ? data.token : null;
}

async function handler(request: NextRequest, { params }: Context) {
  const path = (await params).path.join("/");
  const method = request.method;
  if (!ALLOWED_ROUTES[path]?.includes(method)) return jsonError("No encontrado", 404);
  if (method !== "GET" && !isSameOrigin(request)) return jsonError("Origen no permitido", 403);

  let token = request.cookies.get(TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!token && !refreshToken) return jsonError("No autorizado", 401);

  const body = method === "GET" ? undefined : await request.text();
  // Al backend solo se envían estos encabezados: nada del navegador (cookies, Authorization).
  const callBackend = (accessToken: string) =>
    fetch(backendUrl(path), {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });

  try {
    let response = token ? await callBackend(token) : null;
    let renewed = false;

    if ((!response || response.status === 401) && refreshToken) {
      const newToken = await refreshAccessToken(refreshToken);
      if (!newToken) {
        const expired = jsonError("Sesión expirada", 401);
        clearSessionCookies(expired);
        return expired;
      }
      token = newToken;
      renewed = true;
      response = await callBackend(newToken);
    }

    const result = new NextResponse(await response!.text(), {
      status: response!.status,
      headers: { "Content-Type": response!.headers.get("content-type") ?? "application/json" },
    });
    if (renewed && token) setSessionCookies(result, token);
    return result;
  } catch {
    return jsonError("Servicio no disponible", 502);
  }
}

export { handler as GET, handler as POST, handler as PATCH };
