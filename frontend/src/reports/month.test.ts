import { describe, expect, it } from "vitest";
import {
    dailyRows,
    earlierRows,
    type MonthReportDto,
    monthSteps,
    monthWindow,
    resolveMonth,
} from "./month";
import { indicatorRows, summaryTiles } from "./period";
import { parseReportsSearch } from "./search";

// 1.1.2027 in Helsinki, still 2026 in UTC.
const NOW = new Date("2026-12-31T23:00:00Z");

const EMPTY: MonthReportDto = {
    period: "2026-11",
    days: 0,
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
        rain_total: 0,
        wettest_day: null,
    },
    indicators: {
        frost_days: 0,
        ice_days: 0,
        hot_days: 0,
        tropical_nights: 0,
        rain_days: 0,
        longest_dry_spell: null,
        longest_wet_spell: null,
        first_autumn_frost: null,
        last_spring_frost: null,
        effective_heat_sum: 0,
        heating_degree_days: 0,
    },
    earlier_years: [],
};

const itemValue = (items: { key: string; value: string }[], key: string) =>
    items.find((item) => item.key === key)?.value;

describe("the month in the URL", () => {
    it("is read once and drops what is malformed", () => {
        const month = { tab: "kuukausi", period: "2026-11" };
        expect(parseReportsSearch(month)).toEqual(month);
        expect(
            parseReportsSearch({ tab: "kuukausi", period: "2026-13" }),
        ).toEqual({ tab: "kuukausi" });
        expect(parseReportsSearch({ scope: "year", year: 2025 })).toEqual({
            scope: "year",
            year: 2025,
        });
    });

    it("defaults to the current Helsinki month", () => {
        expect(resolveMonth({ tab: "kuukausi" }, NOW)).toBe("2027-01");
    });

    it("steps over the year's turn, and leaves the current month unset", () => {
        expect(monthSteps("2026-12", null, NOW)).toEqual({
            back: { tab: "kuukausi", period: "2026-11" },
            forward: { tab: "kuukausi" },
        });
        expect(monthSteps("2027-01", null, NOW).forward).toBeNull();
    });

    it("stops at the station's first month", () => {
        const first = "2025-03-10T12:00:00Z";
        expect(monthSteps("2025-03", first, NOW).back).toBeNull();
        expect(monthSteps("2025-04", first, NOW).back).not.toBeNull();
    });

    it("covers the Helsinki month across a clock change", () => {
        expect(monthWindow("2026-10")).toEqual({
            from: new Date("2026-09-30T21:00:00Z"),
            to: new Date("2026-10-31T22:00:00Z"),
        });
    });
});

describe("the month's figures", () => {
    it("shows 0 as 0, and a dash when no day is complete", () => {
        const full = { ...EMPTY, days: 30 };
        expect(itemValue(summaryTiles(full), "rain_total")).toBe("0,0 mm");
        expect(itemValue(indicatorRows(full), "frost_days")).toBe("0");
        expect(itemValue(summaryTiles(EMPTY), "rain_total")).toBe("–");
        expect(itemValue(indicatorRows(EMPTY), "frost_days")).toBe("–");
    });

    it("lists a spell with its days", () => {
        const report = {
            ...EMPTY,
            days: 30,
            indicators: {
                ...EMPTY.indicators,
                longest_dry_spell: {
                    value: 3,
                    date: "2026-11-02",
                    until: "2026-11-04",
                },
            },
        };
        expect(itemValue(indicatorRows(report), "longest_dry_spell")).toBe(
            "3 vrk (ma 2.11. – ke 4.11.)",
        );
    });

    it("has a row for every day, marking incomplete and missing ones", () => {
        const rows = dailyRows(
            {
                bucket: "day",
                t: [Date.parse("2026-10-31T22:00:00Z")],
                incomplete: [true],
                fields: {
                    temp_c: { min: [-2], mean: [0], max: [1.5] },
                    rain: { values: [0] },
                    wind_gust: { max: [7] },
                    pressure: { mean: [1001.24] },
                },
            },
            "2026-11",
            NOW,
        );
        expect(rows).toHaveLength(30);
        expect(rows[0]).toEqual({
            key: "2026-11-01",
            day: "su 1.11. (vajaa)",
            min: "-2,0°C",
            mean: "0,0°C",
            max: "1,5°C",
            rain: "0,0 mm",
            gust: "7,0 m/s",
            pressure: "1001,2 hPa",
        });
        expect(rows[1]).toMatchObject({ day: "ma 2.11.", rain: "–" });
    });

    it("stops the daily rows at today", () => {
        const empty = { bucket: "day" as const, t: [], fields: {} };
        expect(dailyRows(empty, "2027-01", NOW)).toHaveLength(1);
    });

    it("names earlier years by their year", () => {
        const earlier = { ...EMPTY, period: "2025-11", days: 28 };
        expect(
            earlierRows({ ...EMPTY, earlier_years: [earlier] })[0],
        ).toMatchObject({ year: "2025", days: "28", rain: "0,0 mm" });
    });
});
