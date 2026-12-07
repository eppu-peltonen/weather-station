// What the year-over-year charts share: which years there are, where a day of any year
// sits on the axis and which years are drawn how. The clock is passed in.
import type { Point, Series, SeriesList } from "../chart/types";
import { isoDayOf, startOfDay } from "../format";
import { yearReportPath } from "../reports/year";

export const DAY_MS = 24 * 3_600_000;
/** Every year is drawn on the days of one leap year, so 29 February has its place. */
const AXIS_YEAR = 2024;
/** A chart holds three series, so this year has room for two earlier ones. */
const EARLIER_STYLES = ["dashed", "dotted"] as const;

export type YearPoints = { year: number; points: readonly Point[] };

const yearOf = (date: Date) => Number(isoDayOf(date).slice(0, 4));

/** Every year from the oldest record's to this one; none without records. */
export function yearsSince(firstRecord: string | null, now: Date): number[] {
    if (firstRecord === null) return [];
    const first = yearOf(new Date(firstRecord));
    return Array.from({ length: yearOf(now) - first + 1 }, (_, i) => first + i);
}

/** The yearly report of every year from the oldest record's to this one. */
export const yearReportsToFetch = (firstRecord: string | null, now: Date) =>
    yearsSince(firstRecord, now).map((year) => ({
        year,
        queryKey: ["report-year", year],
        path: yearReportPath(year),
    }));

/** The time a day such as `2026-12-02` is drawn at. */
export const axisTime = (isoDay: string): number =>
    startOfDay(`${AXIS_YEAR}${isoDay.slice(4)}`).getTime();

/**
 * This year as the bold line, then the two latest earlier years as thin dashed and dotted
 * ones. A year without any value is left out.
 */
export function yearSeries(
    years: readonly YearPoints[],
    measure: Series["measure"],
    now: Date,
): SeriesList {
    const thisYear = yearOf(now);
    const line = (
        { year, points }: YearPoints,
        style: Pick<Series, "thin" | "dash">,
    ): Series => ({ name: String(year), measure, points, ...style });
    const withData = years.filter(({ points }) =>
        points.some(([, v]) => v !== null),
    );
    const current = withData
        .filter(({ year }) => year === thisYear)
        .map((y) => line(y, {}));
    const earlier = withData
        .filter(({ year }) => year < thisYear)
        .sort((a, b) => b.year - a.year)
        .slice(0, EARLIER_STYLES.length)
        .map((y, i) => line(y, { thin: true, dash: EARLIER_STYLES[i] }));
    // With nothing to draw, an empty series gives the chart its "no observations" state.
    const [first = line({ year: thisYear, points: [] }, {}), second, third] = [
        ...current,
        ...earlier,
    ];
    return third ? [first, second, third] : second ? [first, second] : [first];
}
