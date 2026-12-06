import type { Point } from "./types";

const BRIDGED_BUCKETS = 2;

/** Puts a missing value into every gap longer than two buckets, so a line breaks there. */
export const breakGaps = (
    points: readonly Point[],
    bucketMs: number,
): Point[] => {
    const out: Point[] = [];
    for (const [i, point] of points.entries()) {
        const previous = points[i - 1];
        if (previous && point[0] - previous[0] > BRIDGED_BUCKETS * bucketMs) {
            out.push([previous[0] + bucketMs, null]);
        }
        out.push(point);
    }
    return out;
};
