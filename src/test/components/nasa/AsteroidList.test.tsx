import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { AsteroidList } from "@/components/nasa/AsteroidList";
import { fetchAsteroids, fetchAsteroidById } from "@/services/nasaAsteroids";

vi.mock("@/services/nasaAsteroids");
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span data-testid="image">{alt}</span>,
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? <div data-testid="modal">{children}</div> : null,
}));

const mockFetchAsteroids = vi.mocked(fetchAsteroids);
const mockFetchAsteroidById = vi.mocked(fetchAsteroidById);

const pageResponse = (page: number, names: string[], totalPages = 3) => ({
  page: { number: page, total_pages: totalPages },
  near_earth_objects: names.map((name, i) => ({ id: `${page}-${i}`, name })),
});

/** Promesa que el test resuelve cuando quiere, para simular respuestas lentas. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

describe("AsteroidList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads the first page and renders the asteroids", async () => {
    mockFetchAsteroids.mockResolvedValue(pageResponse(0, ["Eros", "Apophis"]));

    render(<AsteroidList />);

    expect(await screen.findByText("Eros")).toBeInTheDocument();
    expect(screen.getByText("Apophis")).toBeInTheDocument();
    expect(mockFetchAsteroids).toHaveBeenCalledWith(0);
    expect(screen.getByText("Anterior")).toBeDisabled();
  });

  it("requests the next page when clicking Siguiente", async () => {
    mockFetchAsteroids.mockImplementation(async (page = 0) => pageResponse(page, [`Page ${page}`]));

    render(<AsteroidList />);
    await screen.findByText("Page 0");

    fireEvent.click(screen.getByText("Siguiente"));

    expect(await screen.findByText("Page 1")).toBeInTheDocument();
    expect(mockFetchAsteroids).toHaveBeenLastCalledWith(1);
    expect(screen.getByText("Anterior")).toBeEnabled();
  });

  it("disables Siguiente on the last page", async () => {
    mockFetchAsteroids.mockResolvedValue(pageResponse(0, ["Only"], 1));

    render(<AsteroidList />);
    await screen.findByText("Only");

    expect(screen.getByText("Siguiente")).toBeDisabled();
  });

  it("ignores a slow response from a page the user already left", async () => {
    const slowPage1 = deferred<ReturnType<typeof pageResponse>>();
    mockFetchAsteroids.mockImplementation((page = 0) =>
      page === 1 ? slowPage1.promise : Promise.resolve(pageResponse(page, [`Page ${page}`]))
    );

    render(<AsteroidList />);
    await screen.findByText("Page 0");

    // Página 1 queda pendiente (lenta) y el usuario sigue a la página 2 (rápida)
    fireEvent.click(screen.getByText("Siguiente"));
    fireEvent.click(screen.getByText("Siguiente"));
    expect(await screen.findByText("Page 2")).toBeInTheDocument();

    // Llega tarde la respuesta de la página 1: no debe reemplazar a la página 2
    await act(async () => {
      slowPage1.resolve(pageResponse(1, ["Stale page 1"]));
    });

    expect(screen.queryByText("Stale page 1")).not.toBeInTheDocument();
    expect(screen.getByText("Page 2")).toBeInTheDocument();
  });

  it("opens the detail of the clicked asteroid", async () => {
    mockFetchAsteroids.mockResolvedValue(pageResponse(0, ["Eros"]));
    mockFetchAsteroidById.mockResolvedValue({
      name: "433 Eros",
      absolute_magnitude_h: 10.4,
      estimated_diameter: { kilometers: { estimated_diameter_max: 37.5 } },
      is_potentially_hazardous_asteroid: false,
    });

    render(<AsteroidList />);
    fireEvent.click(await screen.findByText("Eros"));

    expect(mockFetchAsteroidById).toHaveBeenCalledWith("0-0");
    expect(await screen.findByText("Magnitud absoluta: 10.4")).toBeInTheDocument();
  });

  it("does not crash when the API fails", async () => {
    mockFetchAsteroids.mockRejectedValue(new Error("Network error"));

    render(<AsteroidList />);

    await waitFor(() => expect(mockFetchAsteroids).toHaveBeenCalled());
    expect(screen.getByText(/Asteroides cercanos a la Tierra/)).toBeInTheDocument();
  });
});
