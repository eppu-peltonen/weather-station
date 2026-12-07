import { describe, expect, it } from "vitest";
import { manifest, surfaceColours } from "./pwa";

describe("surfaceColours", () => {
    it("reads both themes from the token", () => {
        expect(
            surfaceColours("--surface: light-dark(#faf7f0, #1e1f22);"),
        ).toEqual({ light: "#faf7f0", dark: "#1e1f22" });
    });

    it("says what to restore when the token is gone", () => {
        expect(() => surfaceColours("")).toThrow(/--surface/);
    });
});

describe("manifest", () => {
    const m = manifest({ light: "#ffffff", dark: "#000000" });

    it("opens as a standalone app with the page colour", () => {
        expect(m.display).toBe("standalone");
        expect(m.theme_color).toBe("#ffffff");
    });

    it("has the 192 and 512 icons browsers require", () => {
        const sizes = m.icons.map((i) => i.sizes);
        expect(sizes).toContain("192x192");
        expect(sizes).toContain("512x512");
    });
});
