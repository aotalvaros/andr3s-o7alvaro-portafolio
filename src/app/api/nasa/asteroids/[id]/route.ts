import { NextRequest } from "next/server";
import { badRequest, nasaUrl, proxyJson } from "@/lib/apiProxy";

// Los ids de asteroides de la NASA son numéricos.
const ASTEROID_ID = /^\d{1,12}$/;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!ASTEROID_ID.test(id)) return badRequest("Invalid asteroid id");

  return proxyJson(nasaUrl(`/neo/rest/v1/neo/${id}`), 86400);
}
