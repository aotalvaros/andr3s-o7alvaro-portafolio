import { NextRequest } from "next/server";
import { badRequest, nasaUrl, proxyJson } from "@/lib/apiProxy";
import type { AsteroidDetail } from "@/services/nasa/models/asteroids.interface";

// Los ids de asteroides de la NASA son numéricos.
const ASTEROID_ID = /^\d{1,12}$/;
const NEXT_APPROACHES = 3;

interface NeoObject {
  name?: string;
  absolute_magnitude_h?: number;
  is_potentially_hazardous_asteroid?: boolean;
  estimated_diameter?: { meters?: { estimated_diameter_min?: number; estimated_diameter_max?: number } };
  orbital_data?: {
    orbital_period?: string;
    first_observation_date?: string;
    last_observation_date?: string;
    orbit_class?: { orbit_class_type?: string; orbit_class_description?: string };
  };
  close_approach_data?: {
    close_approach_date?: string;
    epoch_date_close_approach?: number;
    orbiting_body?: string;
    miss_distance?: { lunar?: string };
    relative_velocity?: { kilometers_per_hour?: string };
  }[];
}

function toDetail(id: string, neo: NeoObject, now: number): AsteroidDetail {
  const period = Number(neo.orbital_data?.orbital_period);

  return {
    id,
    name: neo.name ?? id,
    hazardous: neo.is_potentially_hazardous_asteroid === true,
    diameterMinM: neo.estimated_diameter?.meters?.estimated_diameter_min ?? 0,
    diameterMaxM: neo.estimated_diameter?.meters?.estimated_diameter_max ?? 0,
    absoluteMagnitude: neo.absolute_magnitude_h ?? null,
    orbitClass: neo.orbital_data?.orbit_class?.orbit_class_type ?? "",
    orbitDescription: neo.orbital_data?.orbit_class?.orbit_class_description ?? "",
    orbitalPeriodDays: Number.isFinite(period) && period > 0 ? period : null,
    firstObservation: neo.orbital_data?.first_observation_date ?? "",
    lastObservation: neo.orbital_data?.last_observation_date ?? "",
    nextApproaches: (neo.close_approach_data ?? [])
      .filter((a) => a.orbiting_body === "Earth" && a.close_approach_date && (a.epoch_date_close_approach ?? 0) >= now)
      .sort((a, b) => (a.epoch_date_close_approach ?? 0) - (b.epoch_date_close_approach ?? 0))
      .slice(0, NEXT_APPROACHES)
      .map((a) => ({
        date: a.close_approach_date ?? "",
        missLunar: Number(a.miss_distance?.lunar ?? 0),
        velocityKmh: Number(a.relative_velocity?.kilometers_per_hour ?? 0),
      })),
    // Se arma con el id validado en vez de reenviar la URL de la API.
    jplUrl: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${id}`,
  };
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!ASTEROID_ID.test(id)) return badRequest("Invalid asteroid id");

  return proxyJson<NeoObject>(nasaUrl(`/neo/rest/v1/neo/${id}`), 86400, (neo) => toDetail(id, neo, Date.now()));
}
