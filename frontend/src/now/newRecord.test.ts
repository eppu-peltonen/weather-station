import { describe, expect, it } from "vitest";
import type { RecordsDto } from "../reports/records";
import type { CurrentDto } from "./current";
import { newRecordNote } from "./newRecord";

const NOW = new Date("2026-07-10T12:00:00Z");
const AT = "2026-07-10T11:00:00Z";

const extremes = (min: number, max: number) => ({
    min: { value: min, at: AT },
    max: { value: max, at: AT },
});

const CURRENT: CurrentDto = {
    date: AT,
    age_seconds: 0,
    values: { rain: 2 },
    today: {
        temp_c: extremes(15, 31),
        wind_gust: extremes(1, 8),
        pressure: extremes(1005, 1012),
    },
    pressure_change_3h: null,
    since_rain_seconds: null,
    rain_month: null,
};

const earlier = (value: number) => ({ value, date: "2025-06-01" });

/** Records of earlier days that CURRENT does not reach. */
const STANDING: RecordsDto = {
    temp_max: earlier(32),
    temp_min: earlier(-30),
    daily_swing: earlier(20),
    wettest_day: earlier(40),
    wettest_month: { value: 120, date: "2025-08" },
    gust_max: earlier(25),
    pressure_max: earlier(1045),
    pressure_min: earlier(960),
    dry_spell: { value: 12, date: "2025-05-01", until: "2025-05-12" },
};

const note = (records: Partial<RecordsDto>, now = NOW) =>
    newRecordNote(CURRENT, { ...STANDING, ...records }, now);

describe("the new record note", () => {
    it("appears when today's high beats the all-time high", () => {
        expect(note({ temp_max: earlier(30) })).toBe(
            "Uusi aseman ennätys tänään: Korkein lämpötila 31,0°C",
        );
    });

    it("appears when the all-time high is already dated today", () => {
        expect(note({ temp_max: { value: 31, date: "2026-07-10" } })).toBe(
            "Uusi aseman ennätys tänään: Korkein lämpötila 31,0°C",
        );
    });

    it("does not appear when no record is beaten or only equalled", () => {
        expect(note({})).toBeNull();
        expect(note({ temp_max: earlier(31) })).toBeNull();
        expect(note({ temp_max: null })).toBeNull();
    });

    it("names every record set, low ones included", () => {
        expect(
            note({ pressure_min: earlier(1006), daily_swing: earlier(15) }),
        ).toBe(
            "Uusi aseman ennätys tänään: Suurin vuorokauden lämpötilavaihtelu 16,0°C, Matalin ilmanpaine 1005,0 hPa",
        );
    });

    it("does not call an earlier day's observation today's", () => {
        const tomorrow = new Date("2026-07-11T12:00:00Z");
        expect(note({ temp_max: earlier(30) }, tomorrow)).toBeNull();
    });
});
