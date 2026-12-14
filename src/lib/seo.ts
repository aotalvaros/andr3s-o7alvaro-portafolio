import type { Metadata } from "next";
import { SITE } from "@/constants/site.constants";

// Imagen generada por app/opengraph-image.tsx.
const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${SITE.name} | Desarrollador Frontend`,
};

/**
 * Metadata completa de una página pública.
 * Next reemplaza (no fusiona) openGraph/twitter del layout cuando una página los
 * define, así que aquí se repiten los campos comunes junto a la imagen OG.
 */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "es_CO",
      siteName: SITE.name,
      url: path,
      title,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}
