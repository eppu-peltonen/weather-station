// The Kuviot tab's decisions: which daily value a measure shows and how days lay out as a
// calendar. Takes and returns data; the API and the clock are at the edge.
import type { HeatSpec } from "../chart/types";
import { formatDate, isoDayOf, shiftDay, startOfDay } from "../format";
import { strings } from "../strings";

export const PATTERN_MEASURES = ["temperature", "rain", "gust"] as const;
export type PatternMeasure = (typeof PATTERN_MEASURES)[number];
export const DEFAULT_PATTERN_MEASURE: PatternMeasure = "temperature";

type DailyField = {
    mean?: number | null;
    max?: number | null;
    total?: number | null;
};

/** One row of /api/daily. */
export type DailyDto = {
    day: string;
    incomplete: boolean;
    fields: Record<string, DailyField | undefined>;
};

const DAYS_IN_WEEK = 7;
/** The most days /api/daily answers with; a longer range shows its latest days. */
const MAX_DAYS = 1500;
const MONTH_FORMAT = /^\d{4}-(\d{2})-(\d{2})$/;

const SOURCES: Record<
    PatternMeasure,
    {
        field: string;
        statistic: keyof DailyField;
        scale: HeatSpec["scale"];
        unit: HeatSpec["unit"];
    }
> = {
    temperature: {
        field: "temp_c",
        statistic: "mean",
        scale: "temperature",
        unit: "°C",
    },
    rain: { field: "rain", statistic: "total", scale: "rain", unit: "mm" },
    gust: { field: "wind_gust", statistic: "max", scale: "wind", unit: "m/s" },
};

/** The days the request asks for, both inclusive. */
export type DayRange = { from: string; to: string };

/** The days a window covers (its end is exclusive), at most what the API answers. */
export function dayRange(
    window: { from: Date; to: Date },
    maxDays = MAX_DAYS,
): DayRange {
    const to = isoDayOf(new Date(window.to.getTime() - 1));
    const from = isoDayOf(window.from);
    const earliest = shiftDay(to, 1 - maxDays);
    return { from: from < earliest ? earliest : from, to };
}

/** A range with nothing in it, for a station without records. */
export const NO_DAYS: DayRange = { from: "1970-01-01", to: "1970-01-01" };

export const dailyPath = ({ from, to }: DayRange) =>
    `/daily?from=${from}&to=${to}`;

/** Monday is 0, Sunday 6. */
const weekdayOf = (day: string) =>
    (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % DAYS_IN_WEEK;

const daysBetween = (from: string, to: string) =>
    Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

const weekLabel = (monday: string) => {
    const [, month, day] = MONTH_FORMAT.exec(monday) ?? [];
    return `${Number(day)}.${Number(month)}.`;
};

/** The day at a cell of the calendar of `range`: weeks run across, Monday to Sunday down. */
export const dayAt = (range: DayRange, column: number, row: number) =>
    shiftDay(range.from, column * DAYS_IN_WEEK + row - weekdayOf(range.from));

/** One cell per day of the range, in the colours of the measure; incomplete days hatched. */
export function calendarSpec(
    days: readonly DailyDto[],
    range: DayRange,
    measure: PatternMeasure,
): HeatSpec {
    const source = SOURCES[measure];
    const offset = weekdayOf(range.from);
    const weeks =
        Math.floor(
            (daysBetween(range.from, range.to) + offset) / DAYS_IN_WEEK,
        ) + 1;
    const position = (day: string) => {
        const index = daysBetween(range.from, day) + offset;
        return [
            Math.floor(index / DAYS_IN_WEEK),
            index % DAYS_IN_WEEK,
        ] as const;
    };
    const inRange = days.filter(
        (d) => d.day >= range.from && d.day <= range.to,
    );
    return {
        kind: "heat",
        title: strings.history.patterns.measures[measure],
        unit: source.unit,
        scale: source.scale,
        columns: Array.from({ length: weeks }, (_, w) =>
            weekLabel(dayAt(range, w, 0)),
        ),
        rows: strings.history.patterns.weekdays,
        cells: inRange.map((d) => [
            ...position(d.day),
            d.fields[source.field]?.[source.statistic] ?? null,
        ]),
        hatched: inRange
            .filter((d) => d.incomplete)
            .map((d) => position(d.day)),
        cellName: (column, row) =>
            formatDate(startOfDay(dayAt(range, column, row))),
    };
}
