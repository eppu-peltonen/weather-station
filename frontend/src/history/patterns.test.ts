import { describe, expect, it } from "vitest";
import type { DailyDto } from "../daily";
import { calendarSpec, dayAt, dayRange } from "./patterns";

const day = (
    iso: string,
    mean: number | null,
    incomplete = false,
): DailyDto => ({
    day: iso,
    incomplete,
    fields: {
        temp_c: { mean },
        rain: { total: 0 },
        wind_gust: { max: 14.2 },
    },
});

// Mon 2026-11-30 .. Sun 2026-12-06 is one week; the range starts on a Wednesday.
const RANGE = { from: "2026-12-02", to: "2026-12-09" };
const DAYS = [
    day("2026-12-02", -1.5),
    day("2026-12-03", -14.8),
    day("2026-12-04", 2, true),
    day("2026-12-07", 0.5),
];

describe("calendarSpec", () => {
    const spec = calendarSpec(DAYS, RANGE, "temperature");

    it("puts the known cold day in its cell with its value", () => {
        // Thursday of the first week.
        expect(spec.cells).toContainEqual([0, 3, -14.8]);
        const coldest = Math.min(...spec.cells.map(([, , v]) => v ?? 0));
        expect(coldest).toBe(-14.8);
    });

    it("starts a new column on Monday", () => {
        expect(spec.cells).toContainEqual([1, 0, 0.5]);
        expect(spec.columns).toEqual(["30.11.", "7.12."]);
    });

    it("hatches incomplete days only", () => {
        expect(spec.hatched).toEqual([[0, 4]]);
    });

    it("keeps a missing value empty and a zero as a value", () => {
        const rain = calendarSpec(DAYS, RANGE, "rain");
        expect(rain.cells[0]).toEqual([0, 2, 0]);
        const gap = calendarSpec(
            [day("2026-12-02", null)],
            RANGE,
            "temperature",
        );
        expect(gap.cells[0][2]).toBeNull();
    });

    it("reads the strongest gust for the gust measure", () => {
        const gust = calendarSpec(DAYS, RANGE, "gust");
        expect(gust.cells[0][2]).toBe(14.2);
        expect(gust.unit).toBe("m/s");
    });

    it("names a cell by its date", () => {
        expect(spec.cellName?.(0, 3)).toBe("to 3.12.");
    });
});

describe("dayAt", () => {
    it("maps a tapped cell back to its date", () => {
        expect(dayAt(RANGE, 0, 3)).toBe("2026-12-03");
        expect(dayAt(RANGE, 1, 0)).toBe("2026-12-07");
    });

    it("round-trips every day of the calendar", () => {
        const all = Array.from({ length: 8 }, (_, i) =>
            day(`2026-12-${String(2 + i).padStart(2, "0")}`, i),
        );
        const spec = calendarSpec(all, RANGE, "temperature");
        for (const [column, row, value] of spec.cells) {
            expect(dayAt(RANGE, column, row)).toBe(
                `2026-12-${String(2 + (value ?? 0)).padStart(2, "0")}`,
            );
        }
    });
});

describe("dayRange", () => {
    it("ends on the last day of an exclusive window", () => {
        const range = dayRange({
            from: new Date("2026-11-30T22:00:00Z"),
            to: new Date("2026-12-02T22:00:00Z"),
        });
        expect(range).toEqual({ from: "2026-12-01", to: "2026-12-02" });
    });

    it("keeps to what the API answers with", () => {
        const range = dayRange({
            from: new Date("2020-01-01T00:00:00Z"),
            to: new Date("2026-12-02T12:00:00Z"),
        });
        expect(range.to).toBe("2026-12-02");
        expect(range.from > "2022-01-01").toBe(true);
    });
});
