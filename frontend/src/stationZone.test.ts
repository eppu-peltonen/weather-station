import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    formatDate,
    formatTime,
    hourOf,
    isoDayOf,
    setStationZone,
    startOfDay,
} from "./format";
import { loadStationZone } from "./meta";

const HOUR_MS = 3_600_000;
const hoursIn = (day: string, next: string) =>
    (startOfDay(next).getTime() - startOfDay(day).getTime()) / HOUR_MS;

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("a station outside Helsinki", () => {
    it("takes its zone from /api/meta", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () =>
                Response.json({ time_zone: "America/Denver", measures: [] }),
            ),
        );

        await loadStationZone(new QueryClient());

        const evening = new Date("2026-12-03T05:30:00Z");
        expect(isoDayOf(evening)).toBe("2026-12-02");
        expect(formatDate(evening)).toBe("ke 2.12.");
        expect(formatTime(evening)).toBe("klo 22.30");
    });

    it("cuts days across both clock changes", () => {
        setStationZone("America/Denver");

        expect(startOfDay("2026-03-08").toISOString()).toBe(
            "2026-03-08T07:00:00.000Z",
        );
        expect(hoursIn("2026-03-08", "2026-03-09")).toBe(23);
        expect(hoursIn("2026-11-01", "2026-11-02")).toBe(25);
        expect(hourOf(new Date("2026-03-08T09:00:00Z"))).toBe(3);
    });

    it("starts a day whose midnight is skipped at the change", () => {
        setStationZone("America/Santiago");

        expect(startOfDay("2026-09-06").toISOString()).toBe(
            "2026-09-06T04:00:00.000Z",
        );
        expect(hoursIn("2026-09-05", "2026-09-06")).toBe(24);
        expect(hoursIn("2026-09-06", "2026-09-07")).toBe(23);
    });

    it("starts a day with two midnights at the first", () => {
        setStationZone("America/Havana");

        expect(startOfDay("2025-11-02").toISOString()).toBe(
            "2025-11-02T04:00:00.000Z",
        );
        expect(hoursIn("2025-11-02", "2025-11-03")).toBe(25);
    });
});
