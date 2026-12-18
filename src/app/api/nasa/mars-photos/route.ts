import { NextRequest, NextResponse } from "next/server";
import { badRequest, parseNumber } from "@/lib/apiProxy";
import { MARS_MAX_PAGE, MARS_PAGE_SIZE, rovers, type Rover } from "@/constants/nasa/rovers";
import type { MarsImage, MarsImagesResponse } from "@/services/nasa/models/marsImages.interface";

// NASA Image and Video Library: pública, sin API key.
const NASA_IMAGES_URL = "https://images-api.nasa.gov/search";
const IMAGES_HOST = "images-assets.nasa.gov";

const MAX_SEARCH_LENGTH = 50;
const SEARCH_PATTERN = /^[\p{L}\p{N} '-]*$/u;

interface NasaLink {
  href?: string;
  rel?: string;
}

interface NasaItem {
  data?: { nasa_id?: string; title?: string; date_created?: string; description?: string }[];
  links?: NasaLink[];
}

interface NasaSearchResponse {
  collection?: { metadata?: { total_hits?: number }; items?: NasaItem[] };
}

// Solo se aceptan imágenes https del CDN de la NASA.
function imageUrl(links: NasaLink[], rel: string) {
  const href = links.find((link) => link.rel === rel)?.href;
  if (!href) return null;
  try {
    const url = new URL(href);
    return url.protocol === "https:" && url.host === IMAGES_HOST ? url.toString() : null;
  } catch {
    return null;
  }
}

function toMarsImage(item: NasaItem): MarsImage | null {
  const data = item.data?.[0];
  const thumbnail = imageUrl(item.links ?? [], "preview");
  if (!data?.nasa_id || !thumbnail) return null;

  return {
    id: data.nasa_id,
    title: data.title ?? data.nasa_id,
    date: data.date_created?.slice(0, 10) ?? "",
    description: data.description ?? "",
    thumbnail,
    image: imageUrl(item.links ?? [], "alternate") ?? thumbnail,
  };
}

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;

  const rover = search.get("rover") ?? "";
  if (!rovers.includes(rover as Rover)) return badRequest("Invalid rover");

  const rawPage = search.get("page");
  const page = rawPage === null ? 1 : parseNumber(rawPage, 1, MARS_MAX_PAGE, true);
  if (page === null) return badRequest("Invalid page");

  const text = (search.get("q") ?? "").trim();
  if (text.length > MAX_SEARCH_LENGTH || !SEARCH_PATTERN.test(text)) return badRequest("Invalid search");

  const url = new URL(NASA_IMAGES_URL);
  url.search = new URLSearchParams({
    q: `${rover} rover ${text}`.trim(),
    media_type: "image",
    center: "JPL",
    keywords: "Mars",
    page: String(page),
    page_size: String(MARS_PAGE_SIZE),
  }).toString();

  try {
    const response = await fetch(url, { next: { revalidate: 3600 } });
    if (!response.ok) {
      const status = response.status === 429 ? 429 : 502;
      return NextResponse.json({ error: "Upstream error" }, { status });
    }

    const body = (await response.json()) as NasaSearchResponse;
    const items = (body.collection?.items ?? []).map(toMarsImage).filter((item) => item !== null);
    const result: MarsImagesResponse = { total: body.collection?.metadata?.total_hits ?? 0, items };

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Upstream unavailable" }, { status: 502 });
  }
}
