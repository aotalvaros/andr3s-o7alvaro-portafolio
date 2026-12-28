import LaboratorioPage from "@/app/(public)/lab/asteroids/page";
import { useMaintenance } from "@/components/maintenance/hooks/useMaintenance";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/components/nasa/asteroids/AsteroidRadar", () => ({
  AsteroidRadar: () => <div data-testid="asteroid-list">Asteroid Radar</div>,
}));

vi.mock("@/components/maintenance/hooks/useMaintenance");

vi.mock("next/dynamic", () => ({
  __esModule: true,
  default: () => {
    const Comp = () => <div data-testid="maintenance-module">Módulo en mantenimiento</div>;
    return Comp;
  },
}));

const mockUseMaintenance = vi.mocked(useMaintenance);

const maintenanceState = (overrides: Partial<ReturnType<typeof useMaintenance>> = {}) => ({
  isInMaintenance: false,
  isAplicationInMaintenance: false,
  maintenanceData: undefined,
  isFetched: true,
  isInitialLoading: false,
  isError: false,
  error: null,
  ...overrides,
});

describe("Test LaboratorioPage Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Should show the maintenance module if isInMaintenance is true", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState({ isInMaintenance: true }));
    render(<LaboratorioPage />);
    expect(screen.getByTestId("maintenance-module")).toBeInTheDocument();
    expect(screen.queryByTestId("asteroid-list")).not.toBeInTheDocument();
  });

  it("Should show the maintenance module if the status request fails", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState({ isError: true }));
    render(<LaboratorioPage />);
    expect(screen.getByTestId("maintenance-module")).toBeInTheDocument();
  });

  it("Should show the asteroid list if isInMaintenance is false", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState());
    render(<LaboratorioPage />);
    expect(screen.getByTestId("asteroid-list")).toBeInTheDocument();
    expect(screen.queryByTestId("maintenance-module")).not.toBeInTheDocument();
  });

  it("Should render the main correctly when not in maintenance", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState());
    render(<LaboratorioPage />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});
