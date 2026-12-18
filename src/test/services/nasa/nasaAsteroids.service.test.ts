import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchAsteroidById, fetchAsteroidFeed } from "@/services/nasa/nasaAsteroids.service";

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));

vi.mock("@/core/infrastructure/http/nasaHttpClientFactory", () => ({
  nasaHttpClient: { get: mockGet },
}));

describe("NASA asteroids service (via /api/nasa proxy)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requests the weekly feed by start date", async () => {
    const feed = { start: "2026-12-17", end: "2026-12-23", items: [] };
    mockGet.mockResolvedValue(feed);

    await expect(fetchAsteroidFeed("2026-12-17")).resolves.toBe(feed);
    expect(mockGet).toHaveBeenCalledWith("/asteroids", { params: { start: "2026-12-17" }, showLoading: false });
  });

  it("requests the detail with an encoded id", async () => {
    mockGet.mockResolvedValue({ id: "1" });

    await fetchAsteroidById("../x?y");

    expect(mockGet).toHaveBeenCalledWith("/asteroids/..%2Fx%3Fy", { showLoading: false });
  });

  it("propagates proxy errors", async () => {
    mockGet.mockRejectedValue(new Error("502"));

    await expect(fetchAsteroidFeed("2026-12-17")).rejects.toThrow("502");
  });
});
