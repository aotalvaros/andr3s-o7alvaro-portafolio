import { NextRequest } from "next/server";
import { badRequest, nasaUrl, parseNumber, proxyJson } from "@/lib/apiProxy";

export async function GET(request: NextRequest) {
  const rawPage = request.nextUrl.searchParams.get("page");
  const page = rawPage === null ? 0 : parseNumber(rawPage, 0, 10000, true);
  if (page === null) return badRequest("Invalid page");

  return proxyJson(nasaUrl("/neo/rest/v1/neo/browse", { page }), 3600);
}
