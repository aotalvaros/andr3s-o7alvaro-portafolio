import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchMarsImages } from "@/services/nasa/nasaMarsImages.service";

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));

vi.mock("@/core/infrastructure/http/nasaHttpClientFactory", () => ({
  nasaHttpClient: { get: mockGet },
}));

describe("Mars Images Service (via /api/nasa proxy)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls the proxy with rover and page and returns its response", async () => {
    const response = { total: 1, items: [{ id: "PIA1" }] };
    mockGet.mockResolvedValue(response);

    const result = await fetchMarsImages({ rover: "curiosity", page: 2 });

    expect(mockGet).toHaveBeenCalledWith("/mars-photos", {
      params: { rover: "curiosity", page: "2" },
      showLoading: false,
    });
    expect(result).toBe(response);
  });

  it("sends the search text only when there is one", async () => {
    mockGet.mockResolvedValue({ total: 0, items: [] });

    await fetchMarsImages({ rover: "spirit", page: 1, search: "crater" });
    expect(mockGet.mock.calls[0][1].params).toEqual({ rover: "spirit", page: "1", q: "crater" });

    await fetchMarsImages({ rover: "spirit", page: 1, search: "" });
    expect(mockGet.mock.calls[1][1].params).not.toHaveProperty("q");
  });

  it("propagates proxy errors", async () => {
    mockGet.mockRejectedValue(new Error("502"));

    await expect(fetchMarsImages({ rover: "perseverance", page: 1 })).rejects.toThrow("502");
  });
});
