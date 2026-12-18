import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ReactNode } from "react";
import { AsteroidRadar } from "@/components/nasa/asteroids/AsteroidRadar";
import { useAsteroidFeed } from "@/components/nasa/hooks/useAsteroidFeed";
import type { Asteroid } from "@/services/nasa/models/asteroids.interface";

vi.mock("@/components/nasa/hooks/useAsteroidFeed");
vi.mock("@/components/nasa/asteroids/AsteroidDetailView", () => ({
  AsteroidDetailView: ({ id }: { id: string }) => <div data-testid="asteroid-detail">{id}</div>,
}));
// Select nativo para poder cambiar el orden en jsdom
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="Ordenar" value={value} onChange={(e) => onValueChange(e.target.value)}>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

const mockFeed = vi.mocked(useAsteroidFeed);

const asteroid = (id: string, overrides: Partial<Asteroid>): Asteroid => ({
  id,
  name: `(${id})`,
  date: "2026-12-17",
  time: "10:00",
  diameterMinM: 5,
  diameterMaxM: 10,
  missKm: 1,
  missLunar: 10,
  velocityKmh: 1000,
  hazardous: false,
  ...overrides,
});

const items = [
  asteroid("far", { missLunar: 150, diameterMaxM: 600, date: "2026-12-18" }),
  asteroid("near", { missLunar: 2, hazardous: true }),
  asteroid("mid", { missLunar: 40, date: "2026-12-23" }),
];

const mockState = (state: Partial<ReturnType<typeof useAsteroidFeed>>) =>
  mockFeed.mockReturnValue({ data: undefined, isLoading: false, isError: false, ...state } as ReturnType<typeof useAsteroidFeed>);

const cardNames = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);

describe("AsteroidRadar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 17, 9, 0));
    mockState({ data: { start: "2026-12-17", end: "2026-12-23", items } });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("requests the current week using the browser date", () => {
    render(<AsteroidRadar />);

    expect(mockFeed).toHaveBeenLastCalledWith("2026-12-17");
    expect(screen.getByTestId("week-range")).toHaveTextContent("17 dic 2026 – 23 dic 2026");
  });

  it("navigates between weeks and can go back to the current one", () => {
    render(<AsteroidRadar />);

    fireEvent.click(screen.getByLabelText("Semana siguiente"));
    expect(mockFeed).toHaveBeenLastCalledWith("2026-12-24");

    fireEvent.click(screen.getByLabelText("Semana anterior"));
    fireEvent.click(screen.getByLabelText("Semana anterior"));
    expect(mockFeed).toHaveBeenLastCalledWith("2026-12-10");

    fireEvent.click(screen.getByText("Volver a esta semana"));
    expect(mockFeed).toHaveBeenLastCalledWith("2026-12-17");
    expect(screen.queryByText("Volver a esta semana")).not.toBeInTheDocument();
  });

  it("shows skeletons while loading", () => {
    mockState({ isLoading: true });

    render(<AsteroidRadar />);

    expect(screen.getByTestId("asteroids-loading")).toBeInTheDocument();
    expect(screen.queryByTestId("asteroid-stats")).not.toBeInTheDocument();
  });

  it("shows an error message", () => {
    mockState({ isError: true });

    render(<AsteroidRadar />);

    expect(screen.getByText(/Error cargando asteroides/)).toBeInTheDocument();
    expect(screen.queryByTestId("asteroids-loading")).not.toBeInTheDocument();
  });

  it("shows the stats and the cards sorted by distance", () => {
    render(<AsteroidRadar />);

    expect(screen.getByTestId("asteroid-stats")).toHaveTextContent("3Esta semana");
    expect(cardNames()).toEqual(["(near)", "(mid)", "(far)"]);
  });

  it("shows one chip per day with its count and filters by day", () => {
    render(<AsteroidRadar />);
    const chips = within(screen.getByRole("group", { name: "Filtrar por día" })).getAllByRole("button");

    expect(chips.map((c) => c.textContent)).toEqual([
      "Todos · 3", "jue 17 · 1", "vie 18 · 1", "sáb 19 · 0", "dom 20 · 0", "lun 21 · 0", "mar 22 · 0", "mié 23 · 1",
    ]);

    fireEvent.click(chips[2]);

    expect(chips[2]).toHaveAttribute("aria-pressed", "true");
    expect(cardNames()).toEqual(["(far)"]);
  });

  it("shows an empty message when the filters match nothing", () => {
    render(<AsteroidRadar />);

    fireEvent.click(screen.getByRole("button", { name: "sáb 19 · 0" }));

    expect(screen.getByText(/No hay asteroides con estos filtros/)).toBeInTheDocument();
  });

  it("filters hazardous asteroids and changes the order", () => {
    render(<AsteroidRadar />);

    fireEvent.change(screen.getByLabelText("Ordenar"), { target: { value: "size" } });
    expect(cardNames()).toEqual(["(far)", "(near)", "(mid)"]);

    fireEvent.click(screen.getByRole("switch", { name: "Solo peligrosos" }));
    expect(cardNames()).toEqual(["(near)"]);
  });

  it("resets the day filter when the week changes", () => {
    render(<AsteroidRadar />);
    fireEvent.click(screen.getByRole("button", { name: "vie 18 · 1" }));

    fireEvent.click(screen.getByLabelText("Semana siguiente"));

    expect(screen.getByRole("button", { name: "Todos · 3" })).toHaveAttribute("aria-pressed", "true");
  });

  it("opens the detail of the clicked asteroid and closes it", async () => {
    render(<AsteroidRadar />);

    fireEvent.click(screen.getByRole("button", { name: /\(mid\)/ }));
    expect(screen.getByTestId("asteroid-detail")).toHaveTextContent("mid");

    fireEvent.click(screen.getByLabelText("Cerrar modal"));
    await waitFor(() => expect(screen.queryByTestId("asteroid-detail")).not.toBeInTheDocument());
  });
});
