// Chart T6: pressure as a line, shaded where the 3 hour change is fast.
import type { BandSpec, LineSpec, Point, Span } from "../chart/types";
import { strings } from "../strings";
import { bandOf, hasBand } from "./band";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const PRESSURE_FIELDS = ["pressure"];

/** A change of at least this many hPa in 3 hours, up or down, is fast. */
export const FAST_CHANGE_HPA = 3;
const THREE_HOURS_MS = 3 * 3_600_000;

/**
 * The stretches of time over which the pressure moved FAST_CHANGE_HPA or more in 3 hours.
 * Each bucket compares itself with the bucket exactly 3 hours earlier, so buckets that
 * don't divide 3 hours (day, month) and holes in the data give no change and no shading.
 * Stretches that touch or overlap are one.
 */
export function fastChangeSpans(points: readonly Point[]): Span[] {
    const at = new Map(points);
    const spans: Span[] = [];
    for (const [t, v] of points) {
        const before = at.get(t - THREE_HOURS_MS);
        if (v === null || before == null) continue;
        if (Math.abs(v - before) < FAST_CHANGE_HPA) continue;
        const last = spans[spans.length - 1];
        if (last && t - THREE_HOURS_MS <= last[1]) {
            last[1] = t;
        } else {
            spans.push([t - THREE_HOURS_MS, t]);
        }
    }
    return spans;
}

export function pressureSpec(dto: HistorySeriesDto): LineSpec | BandSpec {
    const s = strings.history.pressure;
    const points = seriesPoints(dto, "pressure");
    if (hasBand(dto)) {
        return {
            ...bandOf(dto, "pressure", "pressure", s.pressure),
            title: s.title,
            unit: "hPa",
            shade: { name: s.fastChange, spans: fastChangeSpans(points) },
        };
    }
    return {
        kind: "line",
        title: s.title,
        unit: "hPa",
        bucketMs: bucketMs(dto.bucket),
        series: [{ name: s.pressure, measure: "pressure", points }],
        shade: { name: s.fastChange, spans: fastChangeSpans(points) },
    };
}
