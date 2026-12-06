import { describe, expect, it } from "vitest";
import type { SeriesDto } from "./series";
import { windDirection10 } from "./windDirection";

const MIN = 60_000;
const series = (dirs: (number | null)[]): SeriesDto => ({
    t: dirs.map((_, i) => i * 5 * MIN),
    fields: { wind_dir: { values: dirs } },
});

describe("windDirection10", () => {
    it("averages across north", () => {
        expect(windDirection10(series([350, 10]), 5 * MIN)).toBe(0);
    });
    it("ignores records older than 10 minutes", () => {
        expect(windDirection10(series([180, 90, 90, 90]), 15 * MIN)).toBe(90);
    });
    it("is null without a direction", () => {
        expect(windDirection10(series([null, null]), 5 * MIN)).toBeNull();
    });
});
