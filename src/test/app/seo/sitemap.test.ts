import { describe, it, expect } from "vitest";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/constants/site.constants";

describe("sitemap", () => {
  it("should list the home page and the lab pages", () => {
    const urls = sitemap().map((entry) => entry.url);

    expect(urls).toEqual([
      SITE_URL,
      `${SITE_URL}/lab/weather`,
      `${SITE_URL}/lab/pokemon`,
      `${SITE_URL}/lab/asteroids`,
      `${SITE_URL}/lab/mars-rover`,
    ]);
  });

  it("should not include private routes", () => {
    const urls = sitemap().map((entry) => entry.url).join(" ");

    expect(urls).not.toContain("/admin");
    expect(urls).not.toContain("/login");
  });

  it("should give the home page the highest priority", () => {
    const [home, ...lab] = sitemap();

    expect(home.priority).toBe(1);
    lab.forEach((entry) => expect(entry.priority).toBeLessThan(1));
  });
});
