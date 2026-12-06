import { describe, expect, it } from "vitest";
import { hasData } from "../chart/summary";
import { EMPTY_SERIES, type HistorySeriesDto } from "./series";
import { metaHasSun, sunSpec } from "./sun";

const dto: HistorySeriesDto = {
    bucket: "hour",
    t: [0, 3_600_000],
    fields: { solar_radiation: { mean: [0, 300] }, uv: { mean: [0, 2] } },
};

describe("sunSpec", () => {
    it("draws radiation and UV in the sun measure, UV dashed on its own axis", () => {
        const spec = sunSpec(dto);
        expect(spec.series.map((s) => s.measure)).toEqual(["sun", "sun"]);
        expect(spec.series[1]?.dash).toBe("dashed");
        expect(spec.series[1]?.rightAxis).toBe(true);
        expect(hasData(spec)).toBe(true);
    });

    it("has no data for a range without sun values", () => {
        expect(hasData(sunSpec(EMPTY_SERIES))).toBe(false);
        const nulls = { ...dto, fields: { uv: { mean: [null, null] } } };
        expect(hasData(sunSpec(nulls))).toBe(false);
    });
});

describe("metaHasSun", () => {
    it("is false only when meta lists no sun measure", () => {
        expect(metaHasSun(["temp_c"])).toBe(false);
        expect(metaHasSun(["uv"])).toBe(true);
        expect(metaHasSun(undefined)).toBe(true);
    });
});
