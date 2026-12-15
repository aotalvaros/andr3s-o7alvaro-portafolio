import { describe, it, expect } from "vitest";
import robots from "@/app/robots";
import { SITE_URL } from "@/constants/site.constants";

describe("robots", () => {
  it("should allow the public site and block private routes", () => {
    const { rules } = robots();

    expect(rules).toEqual({
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/login"],
    });
  });

  it("should point to the sitemap", () => {
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });
});
