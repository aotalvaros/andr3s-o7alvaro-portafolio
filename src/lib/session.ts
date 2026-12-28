import { NextRequest, NextResponse } from "next/server";

// Cookies de sesión: httpOnly, así que el JavaScript del navegador no puede leerlas.
export const TOKEN_COOKIE = "token";
export const REFRESH_COOKIE = "refreshToken";

const TOKEN_MAX_AGE = 60 * 60; // igual que el JWT del backend (1 h)
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge,
});

export function setSessionCookies(response: NextResponse, token: string, refreshToken?: string) {
  response.cookies.set(TOKEN_COOKIE, token, cookieOptions(TOKEN_MAX_AGE));
  if (refreshToken) response.cookies.set(REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_MAX_AGE));
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set(TOKEN_COOKIE, "", cookieOptions(0));
  response.cookies.set(REFRESH_COOKIE, "", cookieOptions(0));
}

/** Rechaza peticiones que cambian datos si no vienen de este mismo sitio (CSRF). */
export function isSameOrigin(request: NextRequest) {
  return request.headers.get("origin") === request.nextUrl.origin;
}

/** URL del backend; el navegador ya no le habla directamente para las rutas con sesión. */
export function backendUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_BASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_BASE_URL is not set");
  return `${base.replace(/\/+$/, "")}/${path}`;
}

export const jsonError = (error: string, status: number) => NextResponse.json({ error }, { status });
