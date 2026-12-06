import { describe, expect, it } from "vitest";
import { hasData, summarize } from "./summary";
import type { ChartSpec } from "./types";

const H = 3_600_000;
const line: ChartSpec = {
    kind: "line",
    title: "Lämpötila",
    unit: "°C",
    bucketMs: H,
    series: [
        {
            name: "Ulko",
            measure: "outdoor-temp",
            points: [
                [0, -2],
                [H, null],
                [2 * H, 4],
            ],
        },
    ],
};

describe("summarize", () => {
    it("gives range, min, max and mean in Finnish format", () => {
        const text = summarize(line);
        expect(text).toContain("Lämpötila (°C).");
        expect(text).toContain(
            "Ulko: pienin -2,0°C, suurin 4,0°C, keskiarvo 1,0°C.",
        );
        expect(text).toContain("Aikaväli: ");
    });

    it("summarises a wind rose without a range", () => {
        const text = summarize({
            kind: "rose",
            title: "Tuuli",
            unit: "m/s",
            measure: "wind",
            directions: ["P", "I"],
            values: [1, 3],
        });
        expect(text).not.toContain("Aikaväli");
        expect(text).toContain("suurin 3,0 m/s");
    });
});

describe("hasData", () => {
    it("is false when every value is missing", () => {
        const empty: ChartSpec = {
            ...line,
            series: [
                { name: "Ulko", measure: "outdoor-temp", points: [[0, null]] },
            ],
        };
        expect(hasData(empty)).toBe(false);
        expect(hasData(line)).toBe(true);
    });
});
