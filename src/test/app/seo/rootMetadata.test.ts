import { describe, it, expect, vi } from "vitest";
import { SITE, SITE_URL } from "@/constants/site.constants";

// El layout raíz carga fuentes de Google y Analytics; no se necesitan para revisar la metadata.
vi.mock("next/font/google", () => ({ Inter: () => ({ className: "inter" }) }));
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => null }));

const { metadata } = await import("@/app/layout");

describe("root layout metadata", () => {
  it("should resolve relative URLs against the site URL", () => {
    expect(metadata.metadataBase?.toString()).toBe(new URL(SITE_URL).toString());
  });

  it("should use a title template with the site name", () => {
    expect(metadata.title).toEqual({
      default: `${SITE.name} | Desarrollador Frontend`,
      template: `%s | ${SITE.name}`,
    });
  });

  it("should define Open Graph and Twitter defaults", () => {
    expect(metadata.openGraph).toMatchObject({ type: "website", locale: "es_CO", siteName: SITE.name });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("should allow indexing by default", () => {
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });
});
