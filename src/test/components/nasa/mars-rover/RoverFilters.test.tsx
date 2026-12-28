import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ReactNode } from "react";
import { RoverFilters } from "@/components/nasa/mars-rover/RoverFilters";

const { galleryMounts } = vi.hoisted(() => ({ galleryMounts: { count: 0 } }));

vi.mock("@/components/nasa/mars-rover/MarsGallery", async () => {
  const { useEffect } = await import("react");
  return {
    MarsGallery: ({ rover, search }: { rover: string; search?: string }) => {
      useEffect(() => {
        galleryMounts.count++;
      }, []);
      return <div data-testid="gallery">{`${rover}|${search}`}</div>;
    },
  };
});

// Select nativo para poder cambiar el rover en jsdom
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="Rover" value={value} onChange={(e) => onValueChange(e.target.value)}>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectGroup: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

const searchInput = () => screen.getByPlaceholderText(/Busca en inglés/);

describe("RoverFilters", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    galleryMounts.count = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts with Perseverance and no search", () => {
    render(<RoverFilters />);

    expect(screen.getByTestId("gallery")).toHaveTextContent("perseverance|");
  });

  it("lists the four rovers", () => {
    render(<RoverFilters />);

    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Perseverance", "Curiosity", "Opportunity", "Spirit"]);
  });

  it("changes the rover and remounts the gallery so the page resets", () => {
    render(<RoverFilters />);

    fireEvent.change(screen.getByLabelText("Rover"), { target: { value: "spirit" } });

    expect(screen.getByTestId("gallery")).toHaveTextContent("spirit|");
    expect(galleryMounts.count).toBe(2);
  });

  it("debounces and trims the search before sending it to the gallery", () => {
    render(<RoverFilters />);

    fireEvent.change(searchInput(), { target: { value: "  crater " } });
    expect(screen.getByTestId("gallery")).toHaveTextContent("perseverance|");

    act(() => vi.advanceTimersByTime(400));

    expect(screen.getByTestId("gallery")).toHaveTextContent("perseverance|crater");
    expect(galleryMounts.count).toBe(2);
  });

  it("only sends the last value typed within the debounce window", () => {
    render(<RoverFilters />);

    fireEvent.change(searchInput(), { target: { value: "cra" } });
    act(() => vi.advanceTimersByTime(200));
    fireEvent.change(searchInput(), { target: { value: "crater" } });
    act(() => vi.advanceTimersByTime(399));
    expect(screen.getByTestId("gallery")).toHaveTextContent("perseverance|");

    act(() => vi.advanceTimersByTime(1));

    expect(screen.getByTestId("gallery")).toHaveTextContent("perseverance|crater");
  });
});
