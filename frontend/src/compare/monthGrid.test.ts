import { describe, expect, it } from "vitest";
import { buildOption } from "../chart/option";
import { hasData } from "../chart/summary";
import { palette } from "../chart/testPalette";
import { formatValue } from "../format";
import { type PeriodReportDto, summaryTiles } from "../reports/period";
import { monthGridSpec } from "./monthGrid";

const month = (
    period: string,
    mean: number | null,
    rain: number,
    { days = 30, incomplete = 0 } = {},
) =>
    ({
        period,
        days,
        incomplete_days: incomplete,
        summary: { temp_mean: mean, rain_total: rain },
        indicators: {},
    }) as PeriodReportDto;

const january = month("2025-01", -7.25, 0);
const years = [
    { year: 2025, report: { months: [january] } },
    {
        year: 2026,
        report: {
            months: [
                month("2026-03", 1.5, 42.4, { incomplete: 2 }),
                month("2026-04", null, 0, { days: 0, incomplete: 1 }),
            ],
        },
    },
];

describe("monthGridSpec", () => {
    it("puts each month in its year's column and its own row", () => {
        const spec = monthGridSpec(years, "temperature");
        expect(spec.columns).toEqual(["2025", "2026"]);
        expect(spec.rows).toHaveLength(12);
        expect(spec.cells).toEqual([
            [0, 0, -7.25],
            [1, 2, 1.5],
            [1, 3, null],
        ]);
        expect(spec.cellName?.(1, 2)).toBe("maaliskuu 2026");
    });

    it("keeps a dry month as 0 and a month without complete days missing", () => {
        expect(monthGridSpec(years, "rain").cells.map(([, , v]) => v)).toEqual([
            0,
            42.4,
            null,
        ]);
    });

    it("shows the figures of the monthly report", () => {
        const tile = (key: string) =>
            summaryTiles(january).find((t) => t.key === key)?.value;
        const cell = (measure: "temperature" | "rain") => {
            const spec = monthGridSpec(years, measure);
            return formatValue(spec.cells[0][2], spec.unit);
        };
        expect(cell("temperature")).toBe(tile("temp_mean"));
        expect(cell("rain")).toBe(tile("rain_total"));
    });

    it("hatches the months with incomplete days", () => {
        expect(monthGridSpec(years, "rain").hatched).toEqual([
            [1, 2],
            [1, 3],
        ]);
    });

    it("writes each value in its cell, with a comma", () => {
        const option = buildOption(
            monthGridSpec(years, "temperature"),
            palette,
            { height: "tall", wide: false },
        ) as unknown as {
            series: {
                label: {
                    show: boolean;
                    formatter: (item: { value: number[] }) => string;
                };
            }[];
        };
        const { label } = option.series[0];
        expect(label.show).toBe(true);
        expect(label.formatter({ value: [1, 2, 1.5] })).toBe("1,5");
    });

    it("has nothing to draw without records", () => {
        expect(hasData(monthGridSpec([], "temperature"))).toBe(false);
    });
});
