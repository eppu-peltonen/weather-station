// Chart T4: rain per bucket as bars, and the running total as a darker line.
import type { LineSpec, Point } from "../chart/types";
import { strings } from "../strings";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const RAIN_FIELDS = ["rain"];

const isTotalPerBucket = (dto: HistorySeriesDto) =>
    dto.bucket === "day" || dto.bucket === "month";

/**
 * Rain in each bucket. Day and month buckets carry their own total. Raw and hour
 * buckets carry the station's running total for the day, so the rain in a bucket is
 * the rise since the bucket before it (a fall means a new day, which started from 0).
 * The first bucket and the one after a gap have nothing to compare with and stay empty.
 */
export function rainPerBucket(dto: HistorySeriesDto): Point[] {
    const running = seriesPoints(dto, "rain", "max");
    if (isTotalPerBucket(dto)) return running;
    return running.map(([t, v], i): Point => {
        const before = running[i - 1]?.[1];
        if (v === null || before == null) return [t, null];
        return [t, Math.round((v < before ? v : v - before) * 100) / 100];
    });
}

/** The running sum of the bars; a missing bucket adds nothing and shows as a gap. */
export function cumulative(bars: readonly Point[]): Point[] {
    let total = 0;
    return bars.map(([t, v]): Point => {
        if (v === null) return [t, null];
        total = Math.round((total + v) * 100) / 100;
        return [t, total];
    });
}

export function rainSpec(dto: HistorySeriesDto): LineSpec {
    const s = strings.history.rain;
    const bars = rainPerBucket(dto);
    return {
        kind: "bar",
        title: s.title,
        unit: "mm",
        bucketMs: bucketMs(dto.bucket),
        series: [
            { name: s.perBucket, measure: "rain", points: bars },
            {
                name: s.cumulative,
                measure: "rain",
                points: cumulative(bars),
                draw: "line",
                darker: true,
                rightAxis: true,
            },
        ],
    };
}
