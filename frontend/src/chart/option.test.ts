import { describe, expect, it } from "vitest";
import { fixtures } from "./fixtures";
import { buildOption } from "./option";
import { buildTheme } from "./theme";
import { type ChartHeight, chartHeights, type Palette } from "./types";

const palette: Palette = {
    paper: "#fff",
    raised: "#fff",
    ink: "#000",
    muted: "#666",
    hairline: "#ccc",
    measures: {
        "outdoor-temp": "#a00",
        "indoor-temp": "#630",
        rain: "#00a",
        humidity: "#0aa",
        pressure: "#80a",
        wind: "#0a0",
        sun: "#a80",
    },
    heat: { cold: "#00f", neutral: "#eee", hot: "#f00" },
    fontSans: "sans-serif",
    text12: 12,
    text14: 14,
    labelWidth: 640,
};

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

    it("hides axes and title on a sparkline", () => {
        const o = option("line", true, "sparkline");
        expect(o.title.show).toBe(false);
        expect(o.xAxis.show).toBe(false);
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
