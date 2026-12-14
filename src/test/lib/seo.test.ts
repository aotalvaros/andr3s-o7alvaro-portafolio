import { describe, it, expect } from "vitest";
import { pageMetadata } from "@/lib/seo";

describe("pageMetadata", () => {
  const metadata = pageMetadata({
    title: "Pokédex",
    description: "Descripción de prueba",
    path: "/lab/pokemon",
  });

  it("should set title, description and canonical", () => {
    expect(metadata.title).toBe("Pokédex");
    expect(metadata.description).toBe("Descripción de prueba");
    expect(metadata.alternates).toEqual({ canonical: "/lab/pokemon" });
  });

  it("should include the full Open Graph data with the OG image", () => {
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      locale: "es_CO",
      url: "/lab/pokemon",
      title: "Pokédex",
      description: "Descripción de prueba",
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    });
  });

  it("should include the Twitter card with the OG image", () => {
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Pokédex",
      images: ["/opengraph-image"],
    });
  });
});
