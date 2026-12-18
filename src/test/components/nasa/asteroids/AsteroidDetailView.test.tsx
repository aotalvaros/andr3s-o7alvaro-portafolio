/* eslint-disable @next/next/no-img-element */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AsteroidDetailView } from "@/components/nasa/asteroids/AsteroidDetailView";
import { useAsteroidDetail } from "@/components/nasa/hooks/useAsteroidDetail";
import type { AsteroidDetail } from "@/services/nasa/models/asteroids.interface";

vi.mock("@/components/nasa/hooks/useAsteroidDetail");
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const mockHook = vi.mocked(useAsteroidDetail);
const mockState = (state: Partial<ReturnType<typeof useAsteroidDetail>>) =>
  mockHook.mockReturnValue({ data: undefined, isLoading: false, isError: false, ...state } as ReturnType<typeof useAsteroidDetail>);

const detail: AsteroidDetail = {
  id: "2000433",
  name: "433 Eros (A898 PA)",
  hazardous: false,
  diameterMinM: 22006,
  diameterMaxM: 49208,
  absoluteMagnitude: 10.39,
  orbitClass: "AMO",
  orbitDescription: "Near-Earth asteroid orbits",
  orbitalPeriodDays: 642.97,
  firstObservation: "1893-10-29",
  lastObservation: "2021-05-13",
  nextApproaches: [{ date: "2056-01-24", missLunar: 58.4, velocityKmh: 20000 }],
  jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2000433",
};

describe("AsteroidDetailView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requests the detail of the given id and shows a skeleton while loading", () => {
    mockState({ isLoading: true });

    render(<AsteroidDetailView id="2000433" />);

    expect(mockHook).toHaveBeenCalledWith("2000433");
    expect(screen.getByTestId("asteroid-detail-loading")).toBeInTheDocument();
  });

  it("shows an error message", () => {
    mockState({ isError: true });

    render(<AsteroidDetailView id="1" />);

    expect(screen.getByText(/No se pudo cargar el detalle/)).toBeInTheDocument();
  });

  it("shows the orbit data, next approaches and a safe JPL link", () => {
    mockState({ data: detail });

    render(<AsteroidDetailView id="2000433" />);

    expect(screen.getByRole("heading", { name: detail.name })).toBeInTheDocument();
    expect(screen.getByText("✓ Seguro")).toBeInTheDocument();
    expect(screen.getByText("22–49,2 km ≈ una montaña")).toBeInTheDocument();
    expect(screen.getByText("AMO · Near-Earth asteroid orbits")).toBeInTheDocument();
    expect(screen.getByText("643 días")).toBeInTheDocument();
    expect(screen.getByText("10.39")).toBeInTheDocument();
    expect(screen.getByText("29 oct 1893 → 13 may 2021")).toBeInTheDocument();
    expect(screen.getByText(/24 ene 2056 · 🌙 58,4 LD · 🚀 20\.000 km\/h/)).toBeInTheDocument();

    const link = screen.getByRole("link", { name: /NASA JPL/ });
    expect(link).toHaveAttribute("href", detail.jplUrl);
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("shows dashes and a message when data is missing", () => {
    mockState({
      data: { ...detail, hazardous: true, orbitClass: "", absoluteMagnitude: null, orbitalPeriodDays: null, firstObservation: "", nextApproaches: [] },
    });

    render(<AsteroidDetailView id="2000433" />);

    expect(screen.getByText("⚠️ Potencialmente peligroso")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(4);
    expect(screen.getByText("No hay acercamientos futuros registrados.")).toBeInTheDocument();
  });

  it("shows the orbit class without description when NASA omits it", () => {
    mockState({ data: { ...detail, orbitDescription: "" } });

    render(<AsteroidDetailView id="2000433" />);

    expect(screen.getByText("AMO")).toBeInTheDocument();
  });
});
