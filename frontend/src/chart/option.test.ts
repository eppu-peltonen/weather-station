import { describe, expect, it } from "vitest";
import type { DailyDto } from "../daily";
import { calendarSpec } from "../history/patterns";
import { fixtures } from "./fixtures";
import { buildOption } from "./option";
import { palette } from "./testPalette";
import { buildTheme } from "./theme";
import { type ChartHeight, chartHeights, type LineSpec } from "./types";

const option = (
    key: keyof typeof fixtures,
    wide = true,
    height: ChartHeight = "standard",
) =>
    // Round-trips through JSON: the option is plain data, and the tests read it loosely.
    JSON.parse(
        JSON.stringify(buildOption(fixtures[key], palette, { height, wide })),
    );

describe("buildOption", () => {
    it("puts the unit once, in the title", () => {
        expect(option("line").title.text).toBe("Lämpötila (°C)");
    });

    it("labels lines when wide and uses a legend when narrow", () => {
        const wide = option("line", true);
        expect(wide.legend.show).toBe(false);
        expect(wide.series[0].endLabel.show).toBe(true);
        const narrow = option("line", false);
        expect(narrow.legend.show).toBe(true);
        expect(narrow.series[0].endLabel.show).toBe(false);
    });

    it("draws the zero line on temperature charts only", () => {
        expect(option("line").series[0].markLine).toBeDefined();
        expect(option("bar").series[0].markLine).toBeUndefined();
    });

    it("breaks the indoor line where observations are missing", () => {
        const nulls = option("line").series[1].data.filter(
            ([, v]: [number, number | null]) => v === null,
        );
        expect(nulls.length).toBeGreaterThan(0);
    });

    it("centres the temperature heat map on zero", () => {
        const { min, max } = option("heat").visualMap;
        expect(min).toBe(-max);
    });

    it("draws a second series of one measure thinner and dashed", () => {
        const points = [
            [0, 1],
            [3_600_000, 2],
        ] as const;
        const series = (name: string) => ({
            name,
            measure: "outdoor-temp" as const,
            points,
        });
        const spec: LineSpec = {
            kind: "line",
            title: "Lämpötila",
            unit: "°C",
            bucketMs: 3_600_000,
            series: [
                series("a"),
                { ...series("b"), thin: true, dash: "dashed" },
                { ...series("c"), thin: true, dash: "dotted" },
            ],
        };
        const o = JSON.parse(
            JSON.stringify(
                buildOption(spec, palette, { height: "standard", wide: true }),
            ),
        );
        expect(o.series[0].lineStyle).toBeUndefined();
        expect(o.series[1].lineStyle).toEqual({ width: 1, type: "dashed" });
        expect(o.series[2].lineStyle.type).toBe("dotted");
        expect(o.series[1].color).toBe(o.series[0].color);
        expect(o.series[2].color).toBe(o.series[0].color);
    });

    it("hides axes and title on a sparkline", () => {
        const o = option("line", true, "sparkline");
        expect(o.title.show).toBe(false);
        expect(o.xAxis.show).toBe(false);
        expect(o.series[0].endLabel.show).toBe(false);
        expect(chartHeights.sparkline).toBe(40);
    });
});

describe("buildTheme", () => {
    it("has no axis lines and a dashed grid", () => {
        const theme = buildTheme(palette);
        expect(theme.valueAxis.axisLine.show).toBe(false);
        expect(theme.valueAxis.splitLine.lineStyle.type).toBe("dashed");
        expect(theme.timeAxis.splitLine.show).toBe(false);
    });
});

describe("calendar heat map", () => {
    const day = (iso: string, mean: number, incomplete = false): DailyDto => ({
        day: iso,
        rows: 288,
        incomplete,
        fields: { temp_c: { mean }, wind_gust: { max: 9 } },
    });
    const days = [
        day("2026-12-02", 2),
        day("2026-12-03", -14.8, true),
        day("2026-12-04", 0),
    ];
    const range = { from: "2026-12-02", to: "2026-12-04" };
    const layout = { height: "tall", wide: true } as const;
    const built = (measure: "temperature" | "gust") =>
        buildOption(calendarSpec(days, range, measure), palette, layout);
    const plain = (measure: "temperature" | "gust") =>
        JSON.parse(JSON.stringify(built(measure)));

    it("puts the cold day at the cold end of the scale", () => {
        const { visualMap } = plain("temperature");
        expect(visualMap.min).toBe(-14.8);
        expect(visualMap.inRange.color[0]).toBe(palette.heat.cold);
    });

    it("hatches the incomplete day only", () => {
        const { data } = plain("temperature").series[0];
        const decals = data.map(
            (d: { itemStyle?: { decal?: unknown } }) => d.itemStyle?.decal,
        );
        expect(decals[0]).toBeUndefined();
        expect(decals[1]).toBeDefined();
        expect(decals[2]).toBeUndefined();
    });

    it("draws the gust scale in the wind colour", () => {
        expect(plain("gust").visualMap.inRange.color).toEqual([
            palette.surface,
            palette.measures.wind,
        ]);
    });

    it("names a tapped day by its date with its value", () => {
        const { formatter } = built("temperature").tooltip as unknown as {
            formatter: (item: { value: number[] }) => string;
        };
        const text = formatter({ value: [0, 3, -14.8] });
        expect(text).toContain("to 3.12.");
        expect(text).toContain("-14,8°C");
    });
});
