import { describe, expect, it } from "vitest";
import { humidityFields, humiditySpec } from "./humidity";
import { indoorOn } from "./indoor";
import { parseSearch } from "./range";
import type { HistorySeriesDto } from "./series";
import { temperatureFields, temperatureSpec } from "./temperature";

const raw: HistorySeriesDto = {
    bucket: "raw",
    t: [0, 300_000],
    fields: {
        temp_c: { values: [1, 2] },
        feels_like: { values: [0, 1] },
        dew_point: { values: [-1, 0] },
        temp_in_c: { values: [20, 21] },
        humidity: { values: [80, 81] },
        humidity_in: { values: [30, 31] },
    },
};
const hourly: HistorySeriesDto = {
    bucket: "hour",
    t: [0, 3_600_000],
    fields: {
        temp_c: { min: [1, 2], mean: [2, 3], max: [3, 4] },
        temp_in_c: { min: [19, 20], mean: [20, 21], max: [21, 22] },
    },
};

describe("the indoor toggle in the URL", () => {
    it("reads only a true value", () => {
        expect(parseSearch({ indoor: true }).indoor).toBe(true);
        expect(parseSearch({ indoor: "true" }).indoor).toBe(true);
        expect(parseSearch({ indoor: false }).indoor).toBeUndefined();
        expect(parseSearch({ indoor: "yes" }).indoor).toBeUndefined();
        expect(parseSearch({}).indoor).toBeUndefined();
    });
});

describe("indoorOn", () => {
    it("is off when /api/meta lists no indoor reading, even if the URL asks", () => {
        expect(indoorOn({ indoor: true }, ["temp_c", "humidity"])).toBe(false);
        expect(indoorOn({ indoor: true }, undefined)).toBe(false);
        expect(
            temperatureFields(indoorOn({ indoor: true }, ["temp_c"])),
        ).not.toContain("temp_in_c");
        expect(
            humidityFields(indoorOn({ indoor: true }, ["temp_c"])),
        ).not.toContain("humidity_in");
    });

    it("is on when the URL asks and /api/meta lists the indoor readings", () => {
        expect(indoorOn({ indoor: true }, ["temp_c", "temp_in_c"])).toBe(true);
        expect(indoorOn({}, ["temp_c", "temp_in_c"])).toBe(false);
    });
});

describe("indoor series", () => {
    it("asks for the indoor fields only when on", () => {
        expect(temperatureFields(false)).not.toContain("temp_in_c");
        expect(temperatureFields(true)).toContain("temp_in_c");
        expect(humidityFields(true)).toContain("humidity_in");
        expect(humidityFields(false)).not.toContain("humidity_in");
    });

    it("draws indoor temperature dashed in brown-grey, three series at most", () => {
        const spec = temperatureSpec(raw, true);
        if (spec.kind !== "line") throw new Error("not a line");
        expect(spec.series).toHaveLength(3);
        const indoor = spec.series.find((s) => s.measure === "indoor-temp");
        expect(indoor?.dash).toBe("dashed");
    });

    it("draws indoor humidity as a dashed line beside the outdoor one", () => {
        const spec = humiditySpec(raw, true);
        if (spec.kind !== "line") throw new Error("not a line");
        expect(spec.series.map((s) => s.dash)).toEqual([undefined, "dashed"]);
        const off = humiditySpec(raw);
        expect(off.kind === "line" && off.series).toHaveLength(1);
    });

    it("lays indoor over a band, and leaves it out when off", () => {
        const on = temperatureSpec(hourly, true);
        const off = temperatureSpec(hourly);
        if (on.kind !== "band") throw new Error("not a band");
        expect(on.overlay?.dash).toBe("dashed");
        expect(on.overlay?.points.map(([, v]) => v)).toEqual([20, 21]);
        expect(off.kind === "band" && off.overlay).toBeUndefined();
    });
});
