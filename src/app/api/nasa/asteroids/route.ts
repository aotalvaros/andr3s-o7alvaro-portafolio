import { NextRequest } from "next/server";
import { badRequest, nasaUrl, proxyJson } from "@/lib/apiProxy";
import { addDays, parseIsoDate } from "@/utils/isoDate";
import type { Asteroid, AsteroidFeed } from "@/services/nasa/models/asteroids.interface";

// Rango de fechas que cubre NeoWs; el feed admite como máximo 7 días.
const MIN_YEAR = 1900;
const MAX_YEAR = 2199;
const WEEK_DAYS = 7;

interface NeoDiameter {
  meters?: { estimated_diameter_min?: number; estimated_diameter_max?: number };
}

interface NeoFeedObject {
  id?: string;
  name?: string;
  is_potentially_hazardous_asteroid?: boolean;
  estimated_diameter?: NeoDiameter;
  close_approach_data?: {
    close_approach_date?: string;
    close_approach_date_full?: string;
    miss_distance?: { kilometers?: string; lunar?: string };
    relative_velocity?: { kilometers_per_hour?: string };
  }[];
}

interface NeoFeedResponse {
  near_earth_objects?: Record<string, NeoFeedObject[]>;
}

const TIME = /(\d{2}:\d{2})$/;

function toAsteroid(neo: NeoFeedObject): Asteroid | null {
  const approach = neo.close_approach_data?.[0];
  if (!neo.id || !approach?.close_approach_date) return null;

  return {
    id: neo.id,
    name: neo.name ?? neo.id,
    date: approach.close_approach_date,
    time: TIME.exec(approach.close_approach_date_full ?? "")?.[1] ?? "",
    diameterMinM: neo.estimated_diameter?.meters?.estimated_diameter_min ?? 0,
    diameterMaxM: neo.estimated_diameter?.meters?.estimated_diameter_max ?? 0,
    missKm: Number(approach.miss_distance?.kilometers ?? 0),
    missLunar: Number(approach.miss_distance?.lunar ?? 0),
    velocityKmh: Number(approach.relative_velocity?.kilometers_per_hour ?? 0),
    hazardous: neo.is_potentially_hazardous_asteroid === true,
  };
}

export async function GET(request: NextRequest) {
  const start = request.nextUrl.searchParams.get("start");
  const date = parseIsoDate(start);
  if (!start || !date) return badRequest("Invalid start date");

  const year = date.getUTCFullYear();
  if (year < MIN_YEAR || year > MAX_YEAR) return badRequest("Start date out of range");

  const end = addDays(start, WEEK_DAYS - 1);

  return proxyJson<NeoFeedResponse>(
    nasaUrl("/neo/rest/v1/feed", { start_date: start, end_date: end }),
    3600,
    (data): AsteroidFeed => ({
      start,
      end,
      items: Object.values(data.near_earth_objects ?? {})
        .flat()
        .map(toAsteroid)
        .filter((asteroid) => asteroid !== null)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    })
  );
}
