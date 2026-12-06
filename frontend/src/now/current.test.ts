import { describe, expect, it } from "vitest";
import { buildNow, type CurrentDto, formatSpan } from "./current";

const dto = (values: Record<string, number | null>): CurrentDto => ({
    date: "2026-12-06T10:00:00Z",
    age_seconds: 0,
    values,
    pressure_change_3h: null,
    since_rain_seconds: 7200,
});

describe("buildNow", () => {
    it("shows 0 °C as 0", () => {
        const m = buildNow(dto({ temp_c: 0, feels_like: 0 }), 0);
        expect(m.temperature).toBe("0,0°C");
        expect(m.feelsLike).toContain("0,0°");
    });
    it("shows a missing value as a dash", () => {
        expect(buildNow(dto({}), 0).temperature).toBe("–");
    });
    it("is fresh up to 15 minutes and a warning after", () => {
        expect(buildNow(dto({}), 15 * 60).freshness.stale).toBe(false);
        const old = buildNow(dto({}), 15 * 60 + 1).freshness;
        expect(old.stale).toBe(true);
        expect(old.text).toContain("15 min sitten");
    });
    it("words the age", () => {
        expect(buildNow(dto({}), 180).freshness.text).toBe(
            "päivitetty 3 min sitten",
        );
    });
    it("has a tile each for indoor, humidity, wind, pressure and rain", () => {
        const keys = buildNow(dto({}), 0).tiles.map((t) => t.key);
        expect(keys).toEqual([
            "indoor",
            "humidity",
            "wind",
            "pressure",
            "rain",
        ]);
    });
});

describe("formatSpan", () => {
    it("picks minutes, hours or days", () => {
        expect(formatSpan(30)).toBe("0 min");
        expect(formatSpan(7200)).toBe("2 h");
        expect(formatSpan(3 * 86400)).toBe("3 vrk");
    });
});
