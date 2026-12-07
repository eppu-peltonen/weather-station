import { describe, expect, it } from "vitest";
import { metaHasIndoor } from "../meta";
import { buildNow, type CurrentDto, formatSpan, sparkFields } from "./current";

const dto = (
    values: Record<string, number | null>,
    rainMonth: number | null = 0,
): CurrentDto => ({
    date: "2026-12-06T10:00:00Z",
    age_seconds: 0,
    values,
    pressure_change_3h: null,
    since_rain_seconds: 7200,
    rain_month: rainMonth,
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
            "rainMonth",
        ]);
    });
    it("has no indoor tile when /api/meta lists no indoor reading", () => {
        const keys = buildNow(dto({}), 0, null, false).tiles.map((t) => t.key);
        expect(keys).not.toContain("indoor");
        expect(keys).toHaveLength(5);
    });
});

describe("sparkFields", () => {
    it("asks for no indoor field when /api/meta lists none", () => {
        const fields = sparkFields(metaHasIndoor(["temp_c", "humidity"]));
        expect(fields).not.toContain("temp_in_c");
        expect(fields).not.toContain("humidity_in");
        expect(fields).toContain("humidity");
    });
    it("asks for indoor temperature when /api/meta lists it", () => {
        expect(sparkFields(metaHasIndoor(["temp_c", "temp_in_c"]))).toContain(
            "temp_in_c",
        );
    });
});

describe("buildNow month rain and feels-like", () => {
    const monthTile = (rainMonth: number | null) =>
        buildNow(dto({}, rainMonth), 0).tiles.find(
            (t) => t.key === "rainMonth",
        );
    it("shows a month rain of 0 as 0", () => {
        expect(monthTile(0)?.value).toBe("0,0 mm");
    });
    it("shows a missing month rain as a dash", () => {
        expect(monthTile(null)?.value).toBe("–");
    });
    it("shows a missing feels-like as a dash alone", () => {
        expect(buildNow(dto({}), 0).feelsLike).toBe("tuntuu kuin –");
    });
});

describe("formatSpan", () => {
    it("picks minutes, hours or days", () => {
        expect(formatSpan(30)).toBe("0 min");
        expect(formatSpan(7200)).toBe("2 h");
        expect(formatSpan(3 * 86400)).toBe("3 vrk");
    });
});

describe("buildNow sparklines, extremes, trend and compass", () => {
    const at = "2026-12-06T10:00:00Z";
    const base = {
        ...dto({ pressure: 1012, wind_speed: 0, wind_dir: 90 }),
        date: at,
        pressure_change_3h: -2.4,
        today: {
            pressure: {
                min: { value: 1010, at: "2026-12-06T06:00:00Z" },
                max: { value: 1015, at: "2026-12-06T00:30:00Z" },
            },
            wind_gust: { min: null, max: { value: 0, at: at } },
        },
    };
    const series = {
        t: [Date.parse(at) - 300_000, Date.parse(at)],
        fields: {
            pressure: { values: [1013, 1011] },
            wind_dir: { values: [90, 90] },
        },
    };
    const tile = (key: string) =>
        buildNow(base, 0, series).tiles.find((t) => t.key === key);
    it("ends the sparkline on the tile's value", () => {
        const points = tile("pressure")?.spark?.points ?? [];
        expect(points.at(-1)).toEqual([Date.parse(at), 1012]);
        expect(points).toHaveLength(2);
    });
    it("words the pressure trend from the 3 h change", () => {
        expect(tile("pressure")?.trend).toBe("↓ laskee (3 h)");
    });
    it("shows today's extremes with times", () => {
        expect(tile("pressure")?.extremes).toBe(
            "pienin 1010 hPa klo 8.00 · suurin 1015 hPa klo 2.30",
        );
    });
    it("points the compass at the 10 minute mean and shows a gust of 0", () => {
        const c = tile("wind")?.compass;
        expect(c?.degrees).toBe(90);
        expect(c?.gust).toContain("0,0 m/s");
    });
    it("keeps the current gust as the wind tile note", () => {
        const withGust = {
            ...base,
            values: { ...base.values, wind_gust: 3.4 },
        };
        const wind = buildNow(withGust, 0, series).tiles.find(
            (t) => t.key === "wind",
        );
        expect(wind?.note).toBe("puuskat 3,4 m/s");
    });
    it("has no sparkline before the series arrives", () => {
        expect(buildNow(base, 0).tiles[0].spark).toBeUndefined();
    });
});
