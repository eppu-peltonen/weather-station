import { describe, expect, it } from "vitest";
import { buildOption } from "../chart/option";
import { hasData, summarize } from "../chart/summary";
import { palette } from "../chart/testPalette";
import type { DailyDto } from "../daily";
import {
    chosenMonth,
    monthsToFetch,
    monthTemperatureSpec,
    parseCompareSearch,
    type YearDays,
} from "./monthTemperature";

const NOW = new Date("2026-12-07T10:00:00Z");

const day = (iso: string, mean: number | null): DailyDto => ({
    day: iso,
    rows: 288,
    incomplete: false,
    fields: { temp_c: { mean } },
});

const year = (y: number, mean: number | null = 1): YearDays => ({
    year: y,
    days: [day(`${y}-12-01`, mean), day(`${y}-12-02`, mean)],
});

const names = (years: YearDays[]) =>
    monthTemperatureSpec(years, 12, NOW).series.map((s) => s.name);

describe("the month in the URL", () => {
    it("is a number from 1 to 12, else unset", () => {
        expect(parseCompareSearch({ month: 3 })).toEqual({ month: 3 });
        expect(parseCompareSearch({ month: "12" })).toEqual({ month: 12 });
        for (const month of [0, 13, 1.5, "x", undefined]) {
            expect(parseCompareSearch({ month })).toEqual({});
        }
    });

    it("defaults to the current month in Helsinki", () => {
        expect(chosenMonth({}, NOW)).toBe(12);
        expect(chosenMonth({}, new Date("2026-11-30T23:00:00Z"))).toBe(12);
        expect(chosenMonth({ month: 2 }, NOW)).toBe(2);
    });
});

describe("monthsToFetch", () => {
    it("asks for the whole month of every year since the first record", () => {
        expect(monthsToFetch(2, "2024-05-01T00:00:00Z", NOW)).toEqual([
            { year: 2024, range: { from: "2024-02-01", to: "2024-02-29" } },
            { year: 2025, range: { from: "2025-02-01", to: "2025-02-28" } },
            { year: 2026, range: { from: "2026-02-01", to: "2026-02-28" } },
        ]);
        expect(monthsToFetch(12, "2026-01-01T00:00:00Z", NOW)).toEqual([
            { year: 2026, range: { from: "2026-12-01", to: "2026-12-31" } },
        ]);
    });

    it("asks for nothing when the station has no records", () => {
        expect(monthsToFetch(12, null, NOW)).toEqual([]);
    });
});

describe("monthTemperatureSpec", () => {
    it("draws this year bold and earlier years thin, dashed and dotted", () => {
        const spec = monthTemperatureSpec(
            [year(2024), year(2025), year(2026)],
            12,
            NOW,
        );
        expect(spec.series.map((s) => [s.name, s.thin, s.dash])).toEqual([
            ["2026", undefined, undefined],
            ["2025", true, "dashed"],
            ["2024", true, "dotted"],
        ]);
    });

    it("keeps the two latest earlier years", () => {
        expect(names([year(2022), year(2023), year(2024), year(2026)])).toEqual(
            ["2026", "2024", "2023"],
        );
    });

    it("does not list years without data", () => {
        const empty = { year: 2025, days: [] };
        expect(
            names([year(2023), year(2024, null), empty, year(2026)]),
        ).toEqual(["2026", "2023"]);
    });

    it("keeps earlier years thin when this year has no data", () => {
        const spec = monthTemperatureSpec([year(2025)], 12, NOW);
        expect(spec.series.map((s) => [s.name, s.thin])).toEqual([
            ["2025", true],
        ]);
    });

    it("has nothing to draw without any data", () => {
        expect(hasData(monthTemperatureSpec([], 12, NOW))).toBe(false);
    });

    it("puts the same date of each year at the same place", () => {
        const [current, earlier] = monthTemperatureSpec(
            [year(2025), year(2026, 0)],
            12,
            NOW,
        ).series;
        expect(current.points.map(([t]) => t)).toEqual(
            earlier?.points.map(([t]) => t),
        );
        expect(current.points[0][1]).toBe(0);
    });

    it("names days without a year, weekday or time", () => {
        const spec = monthTemperatureSpec([year(2026)], 12, NOW);
        expect(summarize(spec)).toContain("Aikaväli: 1.12.–2.12..");
        const option = buildOption(spec, palette, {
            height: "tall",
            wide: true,
        }) as unknown as {
            xAxis: { axisLabel: { formatter: (t: number) => string } };
            tooltip: { formatter: (p: unknown) => string };
        };
        const time = spec.series[0].points[0][0];
        expect(option.xAxis.axisLabel.formatter(time)).toBe("1.12.");
        expect(option.tooltip.formatter([{ axisValue: time }])).toMatch(
            /^1\.12\.<br\/>/,
        );
    });
});
