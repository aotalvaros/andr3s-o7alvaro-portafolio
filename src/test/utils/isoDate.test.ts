import { describe, it, expect } from "vitest";
import { addDays, parseIsoDate, toLocalIsoDate } from "@/utils/isoDate";

describe("isoDate utils", () => {
  it.each(["2026-12-17", "2028-02-29", "1900-01-01"])("accepts the real date %s", (value) => {
    expect(parseIsoDate(value)?.toISOString().slice(0, 10)).toBe(value);
  });

  it.each([null, "", "2026-02-30", "2027-02-29", "2026-13-01", "2026-12-1", "2026-12-17T00:00", " 2026-12-17", "abc"])(
    "rejects %j",
    (value) => {
      expect(parseIsoDate(value)).toBeNull();
    }
  );

  it.each([
    ["2026-12-17", 6, "2026-12-23"],
    ["2026-12-28", 6, "2027-01-03"],
    ["2028-02-26", 6, "2028-03-03"],
    ["2026-12-17", -7, "2026-12-10"],
  ])("addDays(%s, %i) = %s", (start, days, expected) => {
    expect(addDays(start, days)).toBe(expected);
  });

  it("formats the local date with zero padding", () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
