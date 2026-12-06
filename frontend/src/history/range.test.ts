import { describe, expect, it } from "vitest";
import {
    parseSearch,
    resolveWindow,
    selectRange,
    seriesPath,
    step,
} from "./range";
import { temperatureSpec } from "./temperature";

const NOW = new Date("2026-12-06T10:30:45Z");
const DAY = 24 * 3_600_000;

describe("parseSearch", () => {
    it("keeps valid ranges and drops malformed ones", () => {
        expect(parseSearch({ range: "30d" })).toEqual({
            range: "30d",
            to: undefined,
        });
        expect(parseSearch({ range: "nonsense", to: "x" })).toEqual({
            range: undefined,
            to: undefined,
        });
        expect(
            parseSearch({
                range: "custom",
                from: "2026-12-01",
                to: "2026-12-03",
            }),
        ).toEqual({ range: "custom", from: "2026-12-01", to: "2026-12-03" });
        expect(
            parseSearch({
                range: "custom",
                from: "2026-12-05",
                to: "2026-12-03",
            }),
        ).toEqual({});
    });
});

describe("parseSearch tab and measure", () => {
    it("reads the tab and the measure, and drops unknown ones", () => {
        expect(parseSearch({ tab: "kuviot", measure: "gust" })).toMatchObject({
            tab: "kuviot",
            measure: "gust",
        });
        const other = parseSearch({ tab: "other", measure: "snow" });
        expect(other.tab).toBeUndefined();
        expect(other.measure).toBeUndefined();
    });
});

describe("resolveWindow", () => {
    it.each([
        ["24h", 1],
        ["7d", 7],
        ["30d", 30],
        ["90d", 90],
        ["1y", 365],
    ] as const)("%s spans its length up to now", (range, days) => {
        const w = resolveWindow({ range }, NOW, null);
        expect(w?.to.toISOString()).toBe("2026-12-06T10:30:00.000Z");
        expect((w?.to.getTime() ?? 0) - (w?.from.getTime() ?? 0)).toBe(
            days * DAY,
        );
    });
    it("runs from the first record for kaikki", () => {
        const first = Date.parse("2020-01-01T00:00:00Z");
        expect(
            resolveWindow({ range: "all" }, NOW, first)?.from.getTime(),
        ).toBe(first);
        expect(resolveWindow({ range: "all" }, NOW, null)).toBeNull();
    });
    it("covers whole Helsinki days, the last one included, for a custom pair", () => {
        const w = resolveWindow(
            { range: "custom", from: "2026-12-01", to: "2026-12-03" },
            NOW,
            null,
        );
        expect(w?.from.toISOString()).toBe("2026-11-30T22:00:00.000Z");
        expect(w?.to.toISOString()).toBe("2026-12-03T22:00:00.000Z");
    });
});

describe("step", () => {
    it("moves a preset back by its own length and forward to now", () => {
        const w = resolveWindow({ range: "7d" }, NOW, null);
        if (!w) throw new Error("no window");
        const back = step({ range: "7d" }, w, -1, NOW);
        expect(back.to).toBe("2026-11-29T10:30:00.000Z");
        const backWindow = resolveWindow(back, NOW, null);
        if (!backWindow) throw new Error("no window");
        expect(step(back, backWindow, 1, NOW)).toEqual({
            range: "7d",
            to: undefined,
        });
    });
    it("moves a custom pair by its length in days", () => {
        const search = {
            range: "custom",
            from: "2026-12-01",
            to: "2026-12-03",
        } as const;
        const w = resolveWindow(search, NOW, null);
        if (!w) throw new Error("no window");
        expect(step(search, w, -1, NOW)).toEqual({
            range: "custom",
            from: "2026-11-28",
            to: "2026-11-30",
        });
    });
});

describe("selectRange and seriesPath", () => {
    it("offers the last week as the custom start", () => {
        expect(selectRange("custom", NOW)).toEqual({
            range: "custom",
            from: "2026-11-30",
            to: "2026-12-06",
        });
        expect(selectRange("90d", NOW)).toEqual({ range: "90d" });
    });
    it("asks the server to choose the resolution", () => {
        const w = resolveWindow({ range: "24h" }, NOW, null);
        if (!w) throw new Error("no window");
        expect(seriesPath(w, ["temp_c"])).toBe(
            "/series?from=2026-12-05T10:30:00.000Z&to=2026-12-06T10:30:00.000Z&bucket=auto&fields=temp_c",
        );
    });
});

describe("temperatureSpec", () => {
    it("draws feels-like and dew point thinner and in another line style", () => {
        const spec = temperatureSpec({
            bucket: "raw",
            t: [0, 300_000],
            fields: {
                temp_c: { values: [0, 1] },
                feels_like: { values: [-2, null] },
                dew_point: { values: [-1, -1] },
            },
        });
        if (spec.kind !== "line") throw new Error("not a line");
        expect(spec.series[0].points).toEqual([
            [0, 0],
            [300_000, 1],
        ]);
        expect(spec.series[1]).toMatchObject({ thin: true, dash: "dashed" });
        expect(spec.series[1]?.points[1]).toEqual([300_000, null]);
        expect(spec.series[2]).toMatchObject({ thin: true, dash: "dotted" });
        expect(spec.bucketMs).toBe(300_000);
    });
});
