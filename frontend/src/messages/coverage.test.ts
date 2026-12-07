import { describe, expect, it } from "vitest";
import { buildOption } from "../chart/option";
import { hasData, summarize } from "../chart/summary";
import { palette } from "../chart/testPalette";
import { timeTooltip } from "../chart/tooltip";
import type { DailyDto } from "../daily";
import { startOfDay } from "../format";
import { coverageRange, coverageSpec } from "./coverage";

const day = (iso: string, rows: number): DailyDto => ({
    day: iso,
    rows,
    incomplete: rows < 231,
    fields: {},
});

// A fixture gap: half of 2.12. is missing and all of 3.12.
const DAYS = [
    day("2026-12-01", 288),
    day("2026-12-02", 120),
    day("2026-12-04", 288),
];
const RANGE = { from: "2026-12-01", to: "2026-12-04" };
const at = (iso: string) => startOfDay(iso).getTime();

describe("coverageSpec", () => {
    const spec = coverageSpec(DAYS, RANGE);

    it("draws the gap as short bars, an empty day as 0", () => {
        const option = buildOption(spec, palette, {
            height: "standard",
            wide: true,
        });
        const [series] = JSON.parse(JSON.stringify(option)).series;
        expect(series.type).toBe("bar");
        expect(series.color).toBe(palette.onSurfaceVariant);
        expect(series.data).toEqual([
            [at("2026-12-01"), 288],
            [at("2026-12-02"), 120],
            [at("2026-12-03"), 0],
            [at("2026-12-04"), 288],
        ]);
    });

    it("shows row counts as whole numbers", () => {
        const tooltip = timeTooltip(spec, palette);
        expect(tooltip({ axisValue: at("2026-12-03") })).toContain("<b>0</b>");
        expect(summarize(spec)).toContain("suurin 288 kpl");
    });

    it("has nothing to draw without a finished day", () => {
        expect(hasData(coverageSpec([], null))).toBe(false);
    });
});

describe("coverageRange", () => {
    const now = new Date("2026-12-07T10:00:00Z");

    it("runs from the first observation to yesterday", () => {
        expect(coverageRange("2026-11-30T22:30:00Z", now)).toEqual({
            from: "2026-12-01",
            to: "2026-12-06",
        });
    });

    it("is empty without records or before the first day ends", () => {
        expect(coverageRange(null, now)).toBeNull();
        expect(coverageRange("2026-12-07T05:00:00Z", now)).toBeNull();
    });
});
