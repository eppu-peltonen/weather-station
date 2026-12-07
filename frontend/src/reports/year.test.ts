import { describe, expect, it } from "vitest";
import { parseReportsSearch } from "./search";
import {
    monthRows,
    resolveYear,
    type YearReportDto,
    yearRainSpec,
    yearSteps,
} from "./year";

// 1.1.2027 in Helsinki, still 2026 in UTC.
const NOW = new Date("2026-12-31T23:00:00Z");

const period = (name: string, days: number, rain: number) => ({
    period: name,
    days,
    incomplete_days: 0,
    snow_caveat: false,
    summary: {
        temp_mean: null,
        temp_max: null,
        temp_min: null,
        humidity_mean: null,
        wind_speed_mean: null,
        gust_max: null,
        pressure_mean: null,
        rain_total: rain,
        wettest_day: null,
    },
    indicators: {
        frost_days: 0,
        ice_days: 0,
        hot_days: 0,
        tropical_nights: 0,
        rain_days: 1,
        longest_dry_spell: null,
        longest_wet_spell: null,
        first_autumn_frost: null,
        last_spring_frost: null,
        effective_heat_sum: 0,
        heating_degree_days: 0,
    },
});

const REPORT: YearReportDto = {
    ...period("2026", 5, 8),
    months: [period("2026-03", 3, 3), period("2026-11", 2, 5)],
    records: {
        temp_max: null,
        temp_min: null,
        daily_swing: null,
        wettest_day: null,
        wettest_month: null,
        gust_max: null,
        pressure_max: null,
        pressure_min: null,
        dry_spell: null,
    },
    cumulative_rain: [{ day: "2026-03-15", total: 0 }],
};

describe("the year in the URL", () => {
    it("is read once and drops what is malformed", () => {
        const year = { tab: "vuosi", year: 2025 };
        expect(parseReportsSearch(year)).toEqual(year);
        expect(parseReportsSearch({ tab: "vuosi", year: "x" })).toEqual({
            tab: "vuosi",
        });
    });

    it("defaults to the current Helsinki year", () => {
        expect(resolveYear({ tab: "vuosi" }, NOW)).toBe(2027);
    });

    it("steps between the station's first year and the current one", () => {
        const first = "2026-03-10T12:00:00Z";
        expect(yearSteps(2026, first, NOW)).toEqual({
            back: null,
            forward: { tab: "vuosi" },
        });
        expect(yearSteps(2027, first, NOW)).toEqual({
            back: { tab: "vuosi", year: 2026 },
            forward: null,
        });
    });
});

describe("the year's figures", () => {
    it("lists the months by name and ends with the year's own figures", () => {
        expect(
            monthRows(REPORT).map(({ month, days, rain }) => [
                month,
                days,
                rain,
            ]),
        ).toEqual([
            ["maaliskuu", "3", "3,0 mm"],
            ["marraskuu", "2", "5,0 mm"],
            ["Koko vuosi", "5", "8,0 mm"],
        ]);
    });

    it("draws the rain at the start of each Helsinki day", () => {
        expect(yearRainSpec(REPORT).series[0].points).toEqual([
            [Date.parse("2026-03-14T22:00:00Z"), 0],
        ]);
    });
});
