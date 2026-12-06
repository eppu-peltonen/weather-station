import { describe, expect, it } from "vitest";
import {
    formatDate,
    formatNumber,
    formatTime,
    formatValue,
    kmhToMs,
} from "./format";

describe("formatNumber", () => {
    it("shows 0 as 0", () => {
        expect(formatNumber(0, 0)).toBe("0");
        expect(formatNumber(-0.04, 0)).toBe("0");
    });
    it("shows a missing value as a dash", () => {
        expect(formatNumber(null)).toBe("–");
        expect(formatNumber(undefined)).toBe("–");
        expect(formatNumber(Number.NaN)).toBe("–");
    });
    it("uses a decimal comma", () => {
        expect(formatNumber(3.456)).toBe("3,5");
        expect(formatNumber(-2.25, 2)).toBe("-2,25");
    });
});

describe("formatValue", () => {
    it("adds units", () => {
        expect(formatValue(-3.2, "°C")).toBe("-3,2°C");
        expect(formatValue(81, "%", 0)).toBe("81 %");
        expect(formatValue(1012.4, "hPa")).toBe("1012,4 hPa");
        expect(formatValue(null, "m/s")).toBe("–");
    });
});

describe("kmhToMs", () => {
    it("converts km/h to m/s", () => {
        expect(kmhToMs(36)).toBe(10);
        expect(kmhToMs(0)).toBe(0);
    });
});

describe("dates", () => {
    it("formats Finnish dates in Helsinki time", () => {
        expect(formatDate(new Date("2025-12-02T12:00:00Z"))).toBe("ti 2.12.");
        // 23:30 UTC is already the next day in Helsinki (UTC+2).
        expect(formatDate(new Date("2025-12-02T23:30:00Z"))).toBe("ke 3.12.");
    });
    it("formats the time with a dot", () => {
        expect(formatTime(new Date("2025-12-02T12:00:00Z"))).toBe("klo 14.00");
        expect(formatTime(new Date("2026-07-02T06:05:00Z"))).toBe("klo 9.05");
    });
});
