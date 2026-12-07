import { describe, expect, it } from "vitest";
import { dayRange } from "./daily";

describe("dayRange", () => {
    it("ends on the last day of an exclusive window", () => {
        const range = dayRange({
            from: new Date("2026-11-30T22:00:00Z"),
            to: new Date("2026-12-02T22:00:00Z"),
        });
        expect(range).toEqual({ from: "2026-12-01", to: "2026-12-02" });
    });

    it("keeps to what the API answers with", () => {
        const range = dayRange({
            from: new Date("2020-01-01T00:00:00Z"),
            to: new Date("2026-12-02T12:00:00Z"),
        });
        expect(range.to).toBe("2026-12-02");
        expect(range.from > "2022-01-01").toBe(true);
    });
});
