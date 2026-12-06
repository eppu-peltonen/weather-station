import { describe, expect, it } from "vitest";
import { targetIndex } from "./Tabs";

describe("targetIndex", () => {
    it("moves right", () => {
        expect(targetIndex("ArrowRight", 0, 3)).toBe(1);
    });

    it("wraps from the last tab to the first", () => {
        expect(targetIndex("ArrowRight", 2, 3)).toBe(0);
    });

    it("wraps from the first tab to the last on ArrowLeft", () => {
        expect(targetIndex("ArrowLeft", 0, 3)).toBe(2);
    });

    it("jumps to the first tab on Home", () => {
        expect(targetIndex("Home", 2, 3)).toBe(0);
    });

    it("jumps to the last tab on End", () => {
        expect(targetIndex("End", 0, 3)).toBe(2);
    });

    it("ignores other keys", () => {
        expect(targetIndex("Enter", 1, 3)).toBeUndefined();
    });
});
