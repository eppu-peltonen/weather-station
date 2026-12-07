// Chart C1: a month's daily mean temperature, this year over earlier years. Decides which
// month the URL asks for and which days to fetch; the clock is passed in.
import type { LineSpec, Point } from "../chart/types";
import type { DailyDto, DayRange } from "../daily";
import { isoDayOf } from "../format";
import { monthDays } from "../reports/calendarMonth";
import { strings } from "../strings";
import { axisTime, DAY_MS, yearSeries, yearsSince } from "./yearLines";

/** What the URL holds: the month, 1 to 12; unset is the current one. */
export type CompareSearch = { month?: number };

export type YearDays = { year: number; days: readonly DailyDto[] };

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

const monthRange = (year: number, month: number): DayRange => {
    const { first, last } = monthDays(
        `${year}-${String(month).padStart(2, "0")}`,
    );
    return { from: first, to: last };
};

/** The month in every year from the oldest record's to this one; none without records. */
export function monthsToFetch(
    month: number,
    firstRecord: string | null,
    now: Date,
): { year: number; range: DayRange }[] {
    return yearsSince(firstRecord, now).map((year) => ({
        year,
        range: monthRange(year, month),
    }));
}

const dailyMeans = (days: readonly DailyDto[]): Point[] =>
    days.map((d) => [axisTime(d.day), d.fields.temp_c?.mean ?? null]);

/** One line per year; a year without a temperature in the month is left out. */
export function monthTemperatureSpec(
    years: readonly YearDays[],
    month: number,
    now: Date,
): LineSpec {
    return {
        kind: "line",
        title: strings.compare.temperature(strings.reports.months[month - 1]),
        unit: "°C",
        bucketMs: DAY_MS,
        zeroLine: true,
        dayOfYear: true,
        series: yearSeries(
            years.map(({ year, days }) => ({ year, points: dailyMeans(days) })),
            "outdoor-temp",
            now,
        ),
    };
}
