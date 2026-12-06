import { describe, expect, it } from "vitest";
import { pressureTrend } from "./trend";

describe("pressureTrend", () => {
    it("is rising, steady or falling around ±1 hPa", () => {
        expect(pressureTrend(1)).toBe("rising");
        expect(pressureTrend(0.9)).toBe("steady");
        expect(pressureTrend(0)).toBe("steady");
        expect(pressureTrend(-0.9)).toBe("steady");
        expect(pressureTrend(-1)).toBe("falling");
    });
    it("has none for a missing change", () => {
        expect(pressureTrend(null)).toBeNull();
    });
});
