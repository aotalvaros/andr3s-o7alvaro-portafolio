import { describe, it, expect } from "vitest";
import {
  filterAndSort,
  formatDate,
  formatDayChip,
  formatMeters,
  proximityPercent,
  sizeComparison,
  weekStats,
} from "@/components/nasa/asteroids/utils/asteroidUtils";
import type { Asteroid } from "@/services/nasa/models/asteroids.interface";

const asteroid = (id: string, overrides: Partial<Asteroid> = {}): Asteroid => ({
  id,
  name: id,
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
  asteroid("a", { missLunar: 30, diameterMaxM: 50, velocityKmh: 5000, date: "2026-12-18", time: "01:00" }),
  asteroid("b", { missLunar: 5, diameterMaxM: 300, velocityKmh: 90000, hazardous: true, date: "2026-12-17", time: "20:00" }),
  asteroid("c", { missLunar: 12, diameterMaxM: 8, velocityKmh: 20000, date: "2026-12-17", time: "03:00" }),
];

const ids = (list: Asteroid[]) => list.map((a) => a.id);

describe("asteroidUtils", () => {
  describe("filterAndSort", () => {
    it.each([
      ["distance", ["b", "c", "a"]],
      ["size", ["b", "a", "c"]],
      ["speed", ["b", "c", "a"]],
      ["date", ["c", "b", "a"]],
    ] as const)("sorts by %s", (sort, expected) => {
      expect(ids(filterAndSort(items, { day: null, hazardousOnly: false, sort }))).toEqual(expected);
    });

    it("filters by day and by hazardous", () => {
      expect(ids(filterAndSort(items, { day: "2026-12-17", hazardousOnly: false, sort: "distance" }))).toEqual(["b", "c"]);
      expect(ids(filterAndSort(items, { day: null, hazardousOnly: true, sort: "distance" }))).toEqual(["b"]);
      expect(filterAndSort(items, { day: "2026-12-18", hazardousOnly: true, sort: "distance" })).toEqual([]);
    });

    it("does not mutate the original list", () => {
      const copy = [...items];
      filterAndSort(items, { day: null, hazardousOnly: false, sort: "size" });
      expect(items).toEqual(copy);
    });
  });

  it("computes the week stats", () => {
    expect(weekStats(items)).toEqual({ total: 3, hazardous: 1, closestLunar: 5, biggestM: 300 });
    expect(weekStats([])).toEqual({ total: 0, hazardous: 0, closestLunar: null, biggestM: null });
  });

  it.each([
    [3, "un auto"],
    [5, "un auto"],
    [12, "un bus"],
    [30, "una casa de 3 pisos"],
    [70, "un avión comercial"],
    [120, "un campo de fútbol"],
    [350, "un rascacielos"],
    [900, "un estadio grande"],
    [5000, "una montaña"],
  ])("compares %i m with %s", (meters, expected) => {
    expect(sizeComparison(meters)).toBe(expected);
  });

  it("maps the distance to a 5–100 proximity", () => {
    expect(proximityPercent(0, 100)).toBe(100);
    expect(proximityPercent(50, 100)).toBe(53);
    expect(proximityPercent(100, 100)).toBe(5);
    expect(proximityPercent(10, 0)).toBe(100);
  });

  it("formats sizes in meters or kilometers", () => {
    expect(formatMeters(12.1, 27.2)).toBe("12–27 m");
    expect(formatMeters(1200, 2650)).toBe("1,2–2,7 km");
  });

  it("formats dates in Spanish without depending on the time zone", () => {
    expect(formatDayChip("2026-12-17")).toBe("jue 17");
    expect(formatDate("2026-12-17")).toBe("17 dic 2026");
  });
});
