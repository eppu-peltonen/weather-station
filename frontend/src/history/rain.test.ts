import { describe, expect, it } from "vitest";
import { buildOption } from "../chart/option";
import { palette } from "../chart/testPalette";
import type { Point } from "../chart/types";
import { cumulative, rainPerBucket, rainSpec } from "./rain";
import type { HistorySeriesDto } from "./series";

const raw = (values: (number | null)[]): HistorySeriesDto => ({
    bucket: "raw",
    t: values.map((_, i) => i * 300_000),
    fields: { rain: { values } },
});

const last = (points: readonly Point[]) =>
    points.filter(([, v]) => v !== null).at(-1)?.[1];

describe("rainPerBucket", () => {
    it("turns the running daily total into rain per bucket, across a new day", () => {
        const bars = rainPerBucket(raw([1, 1.5, 1.5, 2, 0.2, 0.4]));
        expect(bars.map(([, v]) => v)).toEqual([null, 0.5, 0, 0.5, 0.2, 0.2]);
    });

    it("counts the whole total in the first bucket after Helsinki midnight", () => {
        const dto: HistorySeriesDto = {
            bucket: "hour",
            t: [
                Date.parse("2026-12-01T21:00:00Z"),
                Date.parse("2026-12-01T22:00:00Z"),
            ],
            fields: { rain: { max: [0.2, 3] } },
        };
        expect(rainPerBucket(dto).map(([, v]) => v)).toEqual([null, 3]);
    });

    it("leaves a gap where the station reported nothing", () => {
        const bars = rainPerBucket(raw([1, 2, null, 3, 3.5]));
        expect(bars.map(([, v]) => v)).toEqual([null, 1, null, null, 0.5]);
    });

    it("takes day buckets as they are, and a 0 stays 0", () => {
        const dto: HistorySeriesDto = {
            bucket: "day",
            t: [0, 86_400_000],
            fields: { rain: { values: [0, 3.2] } },
        };
        expect(rainPerBucket(dto).map(([, v]) => v)).toEqual([0, 3.2]);
    });
});

describe("rainSpec", () => {
    it("ends the cumulative line at the sum of the bars", () => {
        const dto = raw([0.2, 0.7, 0.7, 1.9, 0.3, 1.1]);
        const [bars, total] = rainSpec(dto).series;
        const sum = bars.points.reduce((s, [, v]) => s + (v ?? 0), 0);
        expect(last(total?.points ?? [])).toBeCloseTo(sum, 10);
        expect(cumulative(bars.points).at(-1)?.[1]).toBeCloseTo(sum, 10);
    });

    it("draws bars and a darker line on a second axis", () => {
        const o = JSON.parse(
            JSON.stringify(
                buildOption(rainSpec(raw([0, 1, 2])), palette, {
                    height: "tall",
                    wide: true,
                }),
            ),
        );
        expect(o.series.map((s: { type: string }) => s.type)).toEqual([
            "bar",
            "line",
        ]);
        expect(o.series[1].color).not.toBe(o.series[0].color);
        expect(o.series[1].yAxisIndex).toBe(1);
        expect(o.yAxis).toHaveLength(2);
    });
});
