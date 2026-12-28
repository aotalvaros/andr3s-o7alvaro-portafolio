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

interface RenewedSession {
  token: string;
  /** El backend rota el refresh token; no llega si fue una renovación en paralelo. */
  refreshToken?: string;
}

async function renewSession(refreshToken: string): Promise<RenewedSession | null> {
  const response = await fetch(backendUrl("auth/refresh-token"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const data = (await response.json().catch(() => ({}))) as { token?: unknown; refreshToken?: unknown };
  if (typeof data.token !== "string") return null;
  return { token: data.token, refreshToken: typeof data.refreshToken === "string" ? data.refreshToken : undefined };
}

async function handler(request: NextRequest, { params }: Context) {
  const path = (await params).path.join("/");
  const method = request.method;
  if (!ALLOWED_ROUTES[path]?.includes(method)) return jsonError("No encontrado", 404);
  if (method !== "GET" && !isSameOrigin(request)) return jsonError("Origen no permitido", 403);

  const token = request.cookies.get(TOKEN_COOKIE)?.value;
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
    let renewed: RenewedSession | null = null;

    if ((!response || response.status === 401) && refreshToken) {
      renewed = await renewSession(refreshToken);
      if (!renewed) {
        const expired = jsonError("Sesión expirada", 401);
        clearSessionCookies(expired);
        return expired;
      }
      response = await callBackend(renewed.token);
    }

    const result = new NextResponse(await response!.text(), {
      status: response!.status,
      headers: { "Content-Type": response!.headers.get("content-type") ?? "application/json" },
    });
    if (renewed) setSessionCookies(result, renewed.token, renewed.refreshToken);
    return result;
  } catch {
    return jsonError("Servicio no disponible", 502);
  }
}

export { handler as GET, handler as POST, handler as PATCH };
