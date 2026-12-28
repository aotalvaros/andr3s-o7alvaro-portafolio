import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AsteroidCard } from "@/components/nasa/asteroids/AsteroidCard";
import { AsteroidStats } from "@/components/nasa/asteroids/AsteroidStats";
import type { Asteroid } from "@/services/nasa/models/asteroids.interface";

const asteroid: Asteroid = {
  id: "3666974",
  name: "(2018 FQ4)",
  date: "2026-12-18",
  time: "07:12",
  diameterMinM: 10.2,
  diameterMaxM: 22.8,
  missKm: 6417364,
  missLunar: 16.67,
  velocityKmh: 37490.4,
  hazardous: false,
};

describe("AsteroidCard", () => {
  it("shows the name, size comparison, distance, speed and time", () => {
    render(<AsteroidCard asteroid={asteroid} maxLunar={100} onClick={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "(2018 FQ4)" })).toBeInTheDocument();
    expect(screen.getByText("✓ Seguro")).toBeInTheDocument();
    expect(screen.getByText(/10–23 m ≈ una casa de 3 pisos/)).toBeInTheDocument();
    expect(screen.getByText(/16,7 distancias lunares/)).toBeInTheDocument();
    expect(screen.getByText(/37\.490 km\/h/)).toBeInTheDocument();
    expect(screen.getByText(/vie 18 · 07:12 UTC/)).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Cercanía a la Tierra" })).toHaveAttribute("aria-valuenow", "84");
  });

  it("marks hazardous asteroids and hides the time when unknown", () => {
    render(<AsteroidCard asteroid={{ ...asteroid, hazardous: true, time: "" }} maxLunar={100} onClick={vi.fn()} />);

    expect(screen.getByText("⚠️ Peligroso")).toBeInTheDocument();
    expect(screen.getByText(/vie 18$/)).toBeInTheDocument();
  });

  it("calls onClick when pressed", () => {
    const onClick = vi.fn();
    render(<AsteroidCard asteroid={asteroid} maxLunar={100} onClick={onClick} />);

    fireEvent.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("AsteroidStats", () => {
  it("summarizes the week", () => {
    render(<AsteroidStats items={[asteroid, { ...asteroid, id: "2", hazardous: true, missLunar: 3.25, diameterMaxM: 667.4 }]} />);

    const stats = screen.getByTestId("asteroid-stats");
    expect(stats).toHaveTextContent("2Esta semana");
    expect(stats).toHaveTextContent("⚠️ 1Potencialmente peligrosos");
    expect(stats).toHaveTextContent("3,3 LDEl más cercano");
    expect(stats).toHaveTextContent("667 mEl más grande");
  });

  it("shows dashes when there are no asteroids", () => {
    render(<AsteroidStats items={[]} />);

    expect(screen.getAllByText("—")).toHaveLength(2);
  });
});
