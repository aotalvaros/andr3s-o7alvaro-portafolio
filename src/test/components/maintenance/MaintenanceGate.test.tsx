import { MaintenanceGate } from "@/components/maintenance/MaintenanceGate";
import { useMaintenance } from "@/components/maintenance/hooks/useMaintenance";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/components/maintenance/hooks/useMaintenance");

vi.mock("next/dynamic", () => ({
  __esModule: true,
  default: () => {
    const Comp = ({ moduleName }: { moduleName: string }) => (
      <div data-testid="maintenance-module">{moduleName}</div>
    );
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

const renderGate = (blockOnError?: boolean) =>
  render(
    <MaintenanceGate moduleName="Weather" blockOnError={blockOnError}>
      <div data-testid="module-content">Contenido</div>
    </MaintenanceGate>
  );

describe("MaintenanceGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render the children when the module is available", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState());

    renderGate();

    expect(screen.getByTestId("module-content")).toBeInTheDocument();
    expect(screen.queryByTestId("maintenance-module")).not.toBeInTheDocument();
  });

  it("should render the children while the status is still unknown (server render)", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState({ isFetched: false, isInitialLoading: true }));

    renderGate();

    expect(screen.getByTestId("module-content")).toBeInTheDocument();
  });

  it("should show the maintenance notice with the module name when blocked", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState({ isInMaintenance: true }));

    renderGate();

    expect(screen.getByTestId("maintenance-module")).toHaveTextContent("Weather");
    expect(screen.queryByTestId("module-content")).not.toBeInTheDocument();
  });

  it("should ignore request errors by default", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState({ isError: true }));

    renderGate();

    expect(screen.getByTestId("module-content")).toBeInTheDocument();
  });

  it("should block on request errors when blockOnError is set", () => {
    mockUseMaintenance.mockReturnValue(maintenanceState({ isError: true }));

    renderGate(true);

    expect(screen.getByTestId("maintenance-module")).toBeInTheDocument();
    expect(screen.queryByTestId("module-content")).not.toBeInTheDocument();
  });
});
