import { describe, expect, it } from "vitest";
import { hasData } from "../chart/summary";
import {
    cumulativeRainSpec,
    rainYearsToFetch,
    type YearRain,
} from "./cumulativeRain";

const NOW = new Date("2026-12-07T10:00:00Z");

const year = (y: number, ...totals: number[]): YearRain => ({
    year: y,
    report: {
        cumulative_rain: totals.map((total, i) => ({
            day: `${y}-06-0${i + 1}`,
            total,
        })),
    },
});

describe("rainYearsToFetch", () => {
    it("asks for the yearly report of every year since the first record", () => {
        expect(rainYearsToFetch("2025-05-01T00:00:00Z", NOW)).toEqual([
            { year: 2025, path: "/reports/year/2025" },
            { year: 2026, path: "/reports/year/2026" },
        ]);
        expect(rainYearsToFetch(null, NOW)).toEqual([]);
    });
});

describe("cumulativeRainSpec", () => {
    it("draws one rain line per year, ending at the report's last total", () => {
        const spec = cumulativeRainSpec(
            [year(2025, 1, 4.5), year(2026, 0, 2, 7)],
            NOW,
        );
        expect(
            spec.series.map((s) => [
                s.name,
                s.measure,
                s.dash,
                s.points.at(-1)?.[1],
            ]),
        ).toEqual([
            ["2026", "rain", undefined, 7],
            ["2025", "rain", "dashed", 4.5],
        ]);
    });

    it("keeps a dry year as a line at zero and drops a year without days", () => {
        const spec = cumulativeRainSpec([year(2025), year(2026, 0, 0)], NOW);
        expect(spec.series.map((s) => s.name)).toEqual(["2026"]);
        expect(hasData(spec)).toBe(true);
        expect(hasData(cumulativeRainSpec([year(2026)], NOW))).toBe(false);
    });
});
