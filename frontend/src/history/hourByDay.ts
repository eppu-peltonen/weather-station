// The Kuviot tab's hour-by-day heat map: day across, local hour down, colour is the hourly
// mean temperature. Takes and returns data; the API is at the edge.
import type { HeatSpec } from "../chart/types";
import {
    formatDate,
    formatHour,
    hourOf,
    isoDayOf,
    shiftDay,
    startOfDay,
} from "../format";
import { strings } from "../strings";
import type { DayRange } from "./patterns";
import type { Window } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

const HOURS = 24;
/** Hourly buckets are at most 1500 per request, so 62 whole days. */
export const HOUR_MAX_DAYS = 62;
export const HOUR_FIELDS = ["temp_c"];

/** The span of whole local days a range covers, as a window for the request. */
export const hourWindow = ({ from, to }: DayRange): Window => ({
    from: startOfDay(from),
    to: startOfDay(shiftDay(to, 1)),
});

const daysOf = ({ from, to }: DayRange): string[] => {
    const days = [from];
    while (days[days.length - 1] < to) {
        days.push(shiftDay(days[days.length - 1], 1));
    }
    return days;
};

const dayLabel = (day: string) => {
    const [, month, date] = day.split("-");
    return `${Number(date)}.${Number(month)}.`;
};

/**
 * One cell per local day and hour. Buckets are placed by the local clock, so a clock-change
 * day keeps every row in place: the skipped hour is empty, the repeated one is averaged.
 */
export function hourByDaySpec(
    dto: HistorySeriesDto,
    range: DayRange,
): HeatSpec {
    const days = daysOf(range);
    const column = new Map(days.map((d, i) => [d, i]));
    const sums = new Map<number, { sum: number; count: number }>();
    for (const [t, value] of seriesPoints(dto, "temp_c")) {
        const col = column.get(isoDayOf(new Date(t)));
        if (col === undefined || value === null) continue;
        const key = col * HOURS + hourOf(new Date(t));
        const entry = sums.get(key) ?? { sum: 0, count: 0 };
        sums.set(key, { sum: entry.sum + value, count: entry.count + 1 });
    }
    return {
        kind: "heat",
        title: strings.history.patterns.hourByDay.title,
        unit: "°C",
        scale: "temperature",
        columns: days.map(dayLabel),
        rows: Array.from({ length: HOURS }, (_, h) => String(h)),
        cells: [...sums].map(([key, { sum, count }]) => [
            Math.floor(key / HOURS),
            key % HOURS,
            sum / count,
        ]),
        cellName: (col, row) =>
            `${formatDate(startOfDay(days[col]))} ${formatHour(row)}`,
    };
}
