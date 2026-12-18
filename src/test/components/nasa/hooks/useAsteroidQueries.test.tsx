import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";
import { useAsteroidFeed } from "@/components/nasa/hooks/useAsteroidFeed";
import { useAsteroidDetail } from "@/components/nasa/hooks/useAsteroidDetail";
import { fetchAsteroidById, fetchAsteroidFeed } from "@/services/nasa/nasaAsteroids.service";

vi.mock("@/services/nasa/nasaAsteroids.service");

const mockFeed = vi.mocked(fetchAsteroidFeed);
const mockDetail = vi.mocked(fetchAsteroidById);

const wrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
};

describe("asteroid query hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not request the feed until the date is known", () => {
    const { result } = renderHook(() => useAsteroidFeed(null), { wrapper: wrapper() });

    expect(result.current.fetchStatus).toBe("idle");
    expect(mockFeed).not.toHaveBeenCalled();
  });

  it("requests the feed for the start date", async () => {
    mockFeed.mockResolvedValue({ start: "2026-12-17", end: "2026-12-23", items: [] });

    const { result } = renderHook(() => useAsteroidFeed("2026-12-17"), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockFeed).toHaveBeenCalledWith("2026-12-17");
  });

  it("retries the feed once before reporting the error", async () => {
    mockFeed.mockRejectedValue(new Error("502"));

    const { result } = renderHook(() => useAsteroidFeed("2026-12-17"), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mockFeed).toHaveBeenCalledTimes(2);
  });

  it("requests the detail by id", async () => {
    mockDetail.mockResolvedValue({ id: "42" } as Awaited<ReturnType<typeof fetchAsteroidById>>);

    const { result } = renderHook(() => useAsteroidDetail("42"), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.data).toEqual({ id: "42" }));
    expect(mockDetail).toHaveBeenCalledWith("42");
  });
});
