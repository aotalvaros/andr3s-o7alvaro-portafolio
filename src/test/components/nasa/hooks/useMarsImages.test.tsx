import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";
import { useMarsImages } from "@/components/nasa/hooks/useMarsImages";
import { fetchMarsImages, type FetchMarsImagesParams } from "@/services/nasa/nasaMarsImages.service";

vi.mock("@/services/nasa/nasaMarsImages.service");

const mockFetch = vi.mocked(fetchMarsImages);

const page = (id: string) => ({ total: 30, items: [{ id, title: id, date: "", description: "", thumbnail: "t", image: "i" }] });

const setup = (initial: FetchMarsImagesParams) => {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook((params: FetchMarsImagesParams) => useMarsImages(params), { wrapper, initialProps: initial });
};

describe("useMarsImages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches the images for the given params", async () => {
    mockFetch.mockResolvedValue(page("PIA1"));

    const { result } = setup({ rover: "curiosity", page: 1, search: "crater" });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockFetch).toHaveBeenCalledWith({ rover: "curiosity", page: 1, search: "crater" });
    expect(result.current.data).toEqual(page("PIA1"));
  });

  it("keeps the previous page visible while the next one loads", async () => {
    mockFetch.mockResolvedValueOnce(page("PIA1"));
    let resolveNext!: (value: ReturnType<typeof page>) => void;
    mockFetch.mockReturnValueOnce(new Promise((resolve) => (resolveNext = resolve)));

    const { result, rerender } = setup({ rover: "curiosity", page: 1 });
    await waitFor(() => expect(result.current.data).toEqual(page("PIA1")));

    rerender({ rover: "curiosity", page: 2 });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toEqual(page("PIA1"));
    resolveNext(page("PIA2"));
    await waitFor(() => expect(result.current.data).toEqual(page("PIA2")));
  });

  it("retries once and then reports the error", async () => {
    mockFetch.mockRejectedValue(new Error("502"));

    const { result } = setup({ rover: "spirit", page: 1 });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("uses a different cache entry per rover, search and page", async () => {
    mockFetch.mockResolvedValue(page("PIA1"));

    const { result, rerender } = setup({ rover: "spirit", page: 1 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ rover: "opportunity", page: 1 });
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    rerender({ rover: "opportunity", page: 1, search: "dust" });
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(3));
    rerender({ rover: "spirit", page: 1 });
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});
