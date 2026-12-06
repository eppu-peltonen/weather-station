import { describe, expect, it } from "vitest";
import { buildOption } from "../chart/option";
import { palette } from "../chart/testPalette";
import { fastChangeSpans, pressureSpec } from "./pressure";
import type { HistorySeriesDto } from "./series";

const H = 3_600_000;
const dto = (values: (number | null)[]): HistorySeriesDto => ({
    bucket: "hour",
    t: values.map((_, i) => i * H),
    fields: { pressure: { mean: values } },
});
const points = (values: (number | null)[]) =>
    values.map((v, i) => [i * H, v] as const);

describe("fastChangeSpans", () => {
    it("shades where the 3 hour change reaches 3 hPa", () => {
        expect(fastChangeSpans(points([1000, 1001, 1002, 1003, 1004]))).toEqual(
            [[0, 4 * H]],
        );
    });

    it("counts a fall as well as a rise, and merges neighbours", () => {
        const spans = fastChangeSpans(points([1010, 1009, 1008, 1006, 1004]));
        expect(spans).toEqual([[0, 4 * H]]);
    });

    it("leaves a slow change and a hole unshaded", () => {
        expect(fastChangeSpans(points([1000, 1001, 1001, 1002]))).toEqual([]);
        expect(fastChangeSpans(points([1000, 1010, 1010, null]))).toEqual([]);
    });

    it("keeps separate stretches apart", () => {
        const spans = fastChangeSpans(
            points([
                1000, 1000, 1000, 1004, 1004, 1004, 1004, 1004, 1004, 1000,
            ]),
        );
        expect(spans).toEqual([
            [0, 5 * H],
            [6 * H, 9 * H],
        ]);
    });
});

describe("pressureSpec", () => {
    it("builds a chart option with the shading", () => {
        const spec = pressureSpec(dto([1000, 1001, 1002, 1005]));
        const layout = { height: "tall", wide: true } as const;
        const option = buildOption(spec, palette, layout);
        expect(JSON.stringify(option)).toContain("markArea");
    });
});
