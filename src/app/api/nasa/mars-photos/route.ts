import { NextRequest } from "next/server";
import { badRequest, nasaUrl, parseNumber, proxyJson } from "@/lib/apiProxy";
import { rovers } from "@/constants/nasa/rovers";
import { cameras } from "@/constants/nasa/cameras";

type Rover = (typeof rovers)[number];

const EARTH_DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;

  const rover = search.get("rover") ?? "";
  if (!rovers.includes(rover as Rover)) return badRequest("Invalid rover");

  const params: Record<string, string | number> = {};

  const rawPage = search.get("page");
  const page = rawPage === null ? 1 : parseNumber(rawPage, 1, 1000, true);
  if (page === null) return badRequest("Invalid page");
  params.page = page;

  const rawSol = search.get("sol");
  const earthDate = search.get("earth_date");
  if (rawSol === null && earthDate === null) return badRequest("sol or earth_date is required");

  if (rawSol !== null) {
    const sol = parseNumber(rawSol, 0, 100000, true);
    if (sol === null) return badRequest("Invalid sol");
    params.sol = sol;
  }

  if (earthDate !== null) {
    if (!EARTH_DATE.test(earthDate)) return badRequest("Invalid earth_date");
    params.earth_date = earthDate;
  }

  const camera = search.get("camera");
  if (camera !== null) {
    const allowed: readonly string[] = cameras[rover as Rover];
    if (!allowed.includes(camera.toUpperCase())) return badRequest("Invalid camera");
    params.camera = camera.toUpperCase();
  }

  return proxyJson(nasaUrl(`/mars-photos/api/v1/rovers/${rover}/photos`, params), 86400);
}
