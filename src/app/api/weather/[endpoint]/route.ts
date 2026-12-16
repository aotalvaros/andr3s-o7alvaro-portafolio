import { NextRequest, NextResponse } from "next/server";
import { badRequest, openWeatherUrl, parseNumber, proxyJson } from "@/lib/apiProxy";

// Endpoints de OpenWeather permitidos. Todo lo demás responde 404.
const COORD_ENDPOINTS = {
  weather: { path: "/data/2.5/weather", revalidate: 600, extra: { units: "metric", lang: "sp" } },
  forecast: { path: "/data/2.5/forecast", revalidate: 3600, extra: { units: "metric", lang: "sp" } },
  air_pollution: { path: "/data/2.5/air_pollution", revalidate: 3600, extra: { lang: "es" } },
} as const;

const MAX_QUERY_LENGTH = 100;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ endpoint: string }> }
) {
  const { endpoint } = await params;
  const search = request.nextUrl.searchParams;

  if (endpoint === "geo") {
    const q = search.get("q")?.trim() ?? "";
    if (q.length < 2 || q.length > MAX_QUERY_LENGTH) return badRequest("Invalid query");
    return proxyJson(openWeatherUrl("/geo/1.0/direct", { q, limit: 5 }), 86400);
  }

  if (!Object.hasOwn(COORD_ENDPOINTS, endpoint)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const lat = parseNumber(search.get("lat"), -90, 90);
  const lon = parseNumber(search.get("lon"), -180, 180);
  if (lat === null || lon === null) return badRequest("Invalid coordinates");

  const config = COORD_ENDPOINTS[endpoint as keyof typeof COORD_ENDPOINTS];
  return proxyJson(openWeatherUrl(config.path, { lat, lon, ...config.extra }), config.revalidate);
}
