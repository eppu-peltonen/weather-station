import { describe, expect, it } from "vitest";
import { breakGaps } from "./gaps";

const H = 3_600_000;

describe("breakGaps", () => {
    it("keeps points up to two buckets apart connected", () => {
        const points = [
            [0, 1],
            [H, 2],
            [3 * H, 3],
        ] as const;
        expect(breakGaps(points, H)).toEqual(points);
    });

    it("breaks the line where more than two buckets are missing", () => {
        const out = breakGaps(
            [
                [0, 1],
                [3 * H + 1, 2],
            ],
            H,
        );
        expect(out).toEqual([
            [0, 1],
            [H, null],
            [3 * H + 1, 2],
        ]);
    });

    it("handles no points", () => {
        expect(breakGaps([], H)).toEqual([]);
    });
});
