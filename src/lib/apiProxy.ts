import { NextResponse } from "next/server";

// Utilidades para los Route Handlers que hacen de proxy hacia APIs externas.
// Las claves viven solo en el servidor (variables sin NEXT_PUBLIC_).

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/**
 * Convierte un query param en número dentro de [min, max].
 * Devuelve null si no viene, no es numérico, está fuera de rango
 * o no es entero cuando se exige.
 */
export function parseNumber(
  value: string | null,
  min: number,
  max: number,
  integer = false
): number | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  if (integer && !Number.isInteger(n)) return null;
  return n;
}

// Algunas APIs devuelven enlaces que incluyen la clave
// (p. ej. NASA NEO: links.next = ".../browse?page=1&api_key=...").
const KEY_IN_URL = /([?&](?:api_key|appid)=)[^&"]*/g;

/**
 * Pide JSON a la API externa con caché de datos (ISR) y lo reenvía
 * quitando la clave de cualquier enlace de la respuesta.
 * Nunca devuelve la URL ni el cuerpo de error de la API, porque podrían
 * incluir la clave. Conserva 404 y 429; el resto de errores es 502.
 * `transform` permite devolver solo los campos que usa la UI.
 */
export async function proxyJson<T>(url: URL, revalidate: number, transform?: (data: T) => unknown) {
  try {
    const response = await fetch(url, { next: { revalidate } });
    if (!response.ok) {
      const status = response.status === 404 || response.status === 429 ? response.status : 502;
      return NextResponse.json({ error: "Upstream error" }, { status });
    }
    const body = (await response.text()).replace(KEY_IN_URL, "$1REDACTED");
    const data = JSON.parse(body) as T;
    return NextResponse.json(transform ? transform(data) : data);
  } catch {
    return NextResponse.json({ error: "Upstream unavailable" }, { status: 502 });
  }
}

export function nasaUrl(path: string, params: Record<string, string | number> = {}) {
  const url = new URL(path, "https://api.nasa.gov");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  url.searchParams.set("api_key", process.env.NASA_API_KEY ?? "DEMO_KEY");
  return url;
}

export function openWeatherUrl(path: string, params: Record<string, string | number>) {
  const url = new URL(path, "https://api.openweathermap.org");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  url.searchParams.set("appid", process.env.OPENWEATHER_API_KEY ?? "");
  return url;
}
