import { describe, expect, it } from "vitest";
import { fixtures } from "./fixtures";
import { palette } from "./testPalette";
import { timeTooltip } from "./tooltip";

const HOUR = 3_600_000;
const START = Date.UTC(2026, 0, 5);
const strings = (spec: keyof typeof fixtures, hours: number) =>
    timeTooltip(fixtures[spec], palette)([{ axisValue: START + hours * HOUR }]);

describe("timeTooltip", () => {
    it("lists every series and shows a missing value as a dash", () => {
        const text = strings("line", 22);
        expect(text).toContain("Ulkolämpötila");
        expect(text).toContain("Sisälämpötila");
        expect(text).toMatch(/Ulkolämpötila: <b>-?\d+,\d<\/b>/);
        expect(text).toContain("Sisälämpötila: <b>–</b>");
    });

    it("lists min, max and mean for a band", () => {
        const text = strings("band", 0);
        for (const name of ["Pienin", "Suurin", "Keskiarvo"]) {
            expect(text).toContain(name);
        }
    });
});
