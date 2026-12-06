import { describe, expect, it } from "vitest";
import { buildOption } from "../chart/option";
import { palette } from "../chart/testPalette";
import type { HistorySeriesDto } from "./series";
import { windSpec } from "./wind";

const dto: HistorySeriesDto = {
    bucket: "hour",
    t: [0, 3_600_000, 7_200_000],
    fields: {
        wind_speed: { mean: [2, 0, null] },
        wind_gust: { max: [5, 0, 4] },
    },
};

describe("windSpec", () => {
    it("draws the mean in m/s with the gusts above it", () => {
        const spec = windSpec(dto);
        expect(spec.unit).toBe("m/s");
        expect(spec.high.map(([, v]) => v)).toEqual([5, 0, null]);
    });

    it("never puts the gust band below the mean line", () => {
        const low = windSpec({
            ...dto,
            fields: {
                wind_speed: { mean: [3, 2, 1] },
                wind_gust: { max: [2, 2.5, 0] },
            },
        });
        low.high.forEach(([, v], i) => {
            expect(v).toBeGreaterThanOrEqual(low.mean[i][1] ?? 0);
        });
    });

    it("builds a chart option", () => {
        const layout = { height: "tall", wide: true } as const;
        expect(() => buildOption(windSpec(dto), palette, layout)).not.toThrow();
    });
});
