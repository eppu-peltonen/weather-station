import { describe, expect, it } from "vitest";
import {
    hasNoRecords,
    parseSearch,
    type RecordsDto,
    recordRows,
    recordsPath,
    resolveQuery,
    yearOptions,
} from "./records";

// 1.1.2027 in Helsinki, still 2026 in UTC.
const NOW = new Date("2026-12-31T23:00:00Z");

const NONE: RecordsDto = {
    temp_max: null,
    temp_min: null,
    daily_swing: null,
    wettest_day: null,
    wettest_month: null,
    gust_max: null,
    pressure_max: null,
    pressure_min: null,
    dry_spell: null,
};

const rowOf = (dto: Partial<RecordsDto>, key: keyof RecordsDto) =>
    recordRows({ ...NONE, ...dto }).find((row) => row.key === key);

describe("the records scope", () => {
    it("reads the URL and drops what is malformed", () => {
        expect(parseSearch({})).toEqual({});
        expect(parseSearch({ scope: "week" })).toEqual({});
        expect(parseSearch({ scope: "year", year: 2025 })).toEqual({
            scope: "year",
            year: 2025,
        });
        expect(parseSearch({ scope: "month", month: 13 })).toEqual({
            scope: "month",
        });
    });

    it("asks for the current Helsinki year or month when unset", () => {
        const path = (search: Parameters<typeof resolveQuery>[0]) =>
            recordsPath(resolveQuery(search, NOW));
        expect(path({})).toBe("/records?scope=all");
        expect(path({ scope: "year" })).toBe("/records?scope=year&year=2027");
        expect(path({ scope: "month" })).toBe("/records?scope=month&month=1");
        expect(path({ scope: "month", month: 7 })).toBe(
            "/records?scope=month&month=7",
        );
    });

    it("offers the years of the history and the chosen one", () => {
        expect(yearOptions("2025-03-01T00:00:00Z", 2026, NOW)).toEqual([
            2027, 2026, 2025,
        ]);
        expect(yearOptions(null, 2020, NOW)).toEqual([2027, 2020]);
    });
});

describe("record rows", () => {
    it("shows a point record with its day and time", () => {
        const at = Date.parse("2026-07-10T11:00:00Z");
        const row = rowOf(
            { temp_max: { value: 30.25, date: "2026-07-10", at } },
            "temp_max",
        );
        expect(row?.value).toBe("30,3°C");
        expect(row?.when).toEqual({
            text: "pe 10.7.2026 klo 14.00",
            from: "2026-07-10",
            to: "2026-07-10",
        });
    });

    it("spans the whole of the wettest month", () => {
        const row = rowOf(
            { wettest_month: { value: 0, date: "2028-02" } },
            "wettest_month",
        );
        expect(row?.value).toBe("0,0 mm");
        expect(row?.when).toEqual({
            text: "helmikuu 2028",
            from: "2028-02-01",
            to: "2028-02-29",
        });
    });

    it("spans a dry spell from its first day to its last", () => {
        const row = rowOf(
            {
                dry_spell: {
                    value: 3,
                    date: "2026-06-30",
                    until: "2026-07-02",
                },
            },
            "dry_spell",
        );
        expect(row?.value).toBe("3 vrk");
        expect(row?.when).toEqual({
            text: "ti 30.6.2026 – to 2.7.2026",
            from: "2026-06-30",
            to: "2026-07-02",
        });
    });

    it("shows a missing record as a dash", () => {
        expect(rowOf({}, "gust_max")).toMatchObject({
            value: "–",
            when: null,
        });
        expect(rowOf({}, "dry_spell")?.value).toBe("–");
        expect(hasNoRecords(NONE)).toBe(true);
    });
});
