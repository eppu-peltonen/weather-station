import { describe, expect, it } from "vitest";
import { breakGaps } from "../chart/gaps";
import { palette } from "../chart/testPalette";
import { bandOption } from "../chart/timeOption";
import { humiditySpec } from "./humidity";
import { pressureSpec } from "./pressure";
import type { HistorySeriesDto } from "./series";
import { temperatureSpec } from "./temperature";

const HOUR = 3_600_000;
const field = {
    min: [1, 2, 3, 4],
    mean: [2, 3, 4, 5],
    max: [3, 4, 5, 6],
};
const hourly: HistorySeriesDto = {
    bucket: "hour",
    t: [0, HOUR, 5 * HOUR, 6 * HOUR],
    fields: { temp_c: field, humidity: field, pressure: field },
};
const raw: HistorySeriesDto = {
    bucket: "raw",
    t: [0, 300_000],
    fields: { temp_c: { values: [1, 2] } },
};

describe("bands from hourly buckets upward", () => {
    it("draws temperature, humidity and pressure as a band", () => {
        for (const spec of [
            temperatureSpec(hourly),
            humiditySpec(hourly),
            pressureSpec(hourly),
        ]) {
            expect(spec.kind).toBe("band");
        }
    });

    it("keeps raw temperature as lines", () => {
        expect(temperatureSpec(raw).kind).toBe("line");
    });

    it("takes the band edges from min and max", () => {
        const spec = temperatureSpec(hourly);
        if (spec.kind !== "band") throw new Error("not a band");
        expect(spec.low.map(([, v]) => v)).toEqual([1, 2, 3, 4]);
        expect(spec.high.map(([, v]) => v)).toEqual([3, 4, 5, 6]);
    });

    it("does not bridge a gap of more than two buckets", () => {
        const spec = temperatureSpec(hourly);
        if (spec.kind !== "band") throw new Error("not a band");
        const gapped = breakGaps(spec.mean, spec.bucketMs);
        expect(gapped.some(([, v]) => v === null)).toBe(true);
        const option = bandOption(spec, palette, {
            height: "tall",
            wide: true,
        });
        const mean = option.series[2].data as unknown as [
            number,
            number | null,
        ][];
        expect(mean.some(([, v]) => v === null)).toBe(true);
    });
});
