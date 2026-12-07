// Chart C1: a month's daily mean temperature, this year over earlier years. Decides which
// month the URL asks for, which days to fetch and which years to draw; the clock is passed in.
import type { LineSpec, Point, Series } from "../chart/types";
import type { DailyDto, DayRange } from "../daily";
import { isoDayOf, shiftDay, startOfDay } from "../format";
import { strings } from "../strings";

/** What the URL holds: the month, 1 to 12; unset is the current one. */
export type CompareSearch = { month?: number };

export type YearDays = { year: number; days: readonly DailyDto[] };

const DAY_MS = 24 * 3_600_000;
/** Every year is drawn on the days of one leap year, so 29 February has its place. */
const AXIS_YEAR = 2024;
/** A chart holds three series, so this year has room for two earlier ones. */
const EARLIER_STYLES = ["dashed", "dotted"] as const;

export function parseCompareSearch(
    raw: Record<string, unknown>,
): CompareSearch {
    const month = Number(raw.month);
    return Number.isInteger(month) && month >= 1 && month <= 12
        ? { month }
        : {};
}

export const chosenMonth = (search: CompareSearch, now: Date) =>
    search.month ?? Number(isoDayOf(now).slice(5, 7));

const yearOf = (date: Date) => Number(isoDayOf(date).slice(0, 4));

const monthRange = (year: number, month: number): DayRange => {
    const from = `${year}-${String(month).padStart(2, "0")}-01`;
    // 31 days after the first is always in the next month; its day number steps back to the end.
    const next = shiftDay(from, 31);
    return { from, to: shiftDay(next, -Number(next.slice(8))) };
};

/** The month in every year from the oldest record's to this one; none without records. */
export function monthsToFetch(
    month: number,
    firstRecord: string | null,
    now: Date,
): { year: number; range: DayRange }[] {
    if (firstRecord === null) return [];
    const first = yearOf(new Date(firstRecord));
    return Array.from({ length: yearOf(now) - first + 1 }, (_, i) => ({
        year: first + i,
        range: monthRange(first + i, month),
    }));
}

const dailyMeans = (days: readonly DailyDto[]): Point[] =>
    days.map((d) => [
        startOfDay(`${AXIS_YEAR}${d.day.slice(4)}`).getTime(),
        d.fields.temp_c?.mean ?? null,
    ]);

const yearLine = (
    year: number,
    points: readonly Point[],
    style: Pick<Series, "thin" | "dash">,
): Series => ({
    name: String(year),
    measure: "outdoor-temp",
    points,
    ...style,
});

/**
 * This year as the bold line, then the two latest earlier years as thin dashed and dotted
 * ones. A year without a temperature in the month is left out.
 */
export function monthTemperatureSpec(
    years: readonly YearDays[],
    month: number,
    now: Date,
): LineSpec {
    const thisYear = yearOf(now);
    const withData = years
        .map(({ year, days }) => ({ year, points: dailyMeans(days) }))
        .filter(({ points }) => points.some(([, v]) => v !== null));
    const current = withData
        .filter(({ year }) => year === thisYear)
        .map(({ year, points }) => yearLine(year, points, {}));
    const earlier = withData
        .filter(({ year }) => year < thisYear)
        .sort((a, b) => b.year - a.year)
        .slice(0, EARLIER_STYLES.length)
        .map(({ year, points }, i) =>
            yearLine(year, points, { thin: true, dash: EARLIER_STYLES[i] }),
        );
    // With nothing to draw, an empty series gives the chart its "no observations" state.
    const [first = yearLine(thisYear, [], {}), second, third] = [
        ...current,
        ...earlier,
    ];
    return {
        kind: "line",
        title: strings.compare.temperature(strings.compare.months[month - 1]),
        unit: "°C",
        bucketMs: DAY_MS,
        zeroLine: true,
        dayOfYear: true,
        series: third
            ? [first, second, third]
            : second
              ? [first, second]
              : [first],
    };
}
