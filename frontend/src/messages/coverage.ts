// The Sanomat page's coverage chart: which days it covers and how many rows each received.
// Takes and returns data; the API and the clock are at the edge.
import type { LineSpec, Point } from "../chart/types";
import { type DailyDto, type DayRange, dayRange } from "../daily";
import { isoDayOf, shiftDay, startOfDay } from "../format";
import { strings } from "../strings";

const DAY_MS = 24 * 3_600_000;

/**
 * The finished days of the history: from the first observation to yesterday. Today is
 * left out because it would always look short. Null when no day has finished yet.
 */
export function coverageRange(
    first: string | null,
    now: Date,
): DayRange | null {
    if (first === null) return null;
    const from = new Date(first);
    const today = isoDayOf(now);
    if (isoDayOf(from) >= today) return null;
    return dayRange({ from, to: startOfDay(today) });
}

/** One bar per day of the range; a day /api/daily has no row for received nothing. */
export function coverageSpec(
    days: readonly DailyDto[],
    range: DayRange | null,
): LineSpec {
    const s = strings.messages.coverage;
    const received = new Map(days.map((d) => [d.day, d.rows]));
    const points: Point[] = [];
    if (range) {
        for (let day = range.from; day <= range.to; day = shiftDay(day, 1)) {
            points.push([startOfDay(day).getTime(), received.get(day) ?? 0]);
        }
    }
    return {
        kind: "bar",
        title: s.title,
        unit: "kpl",
        bucketMs: DAY_MS,
        series: [{ name: s.series, measure: "coverage", points }],
    };
}
