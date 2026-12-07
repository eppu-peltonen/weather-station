// Chart C2: cumulative rain, one line per year. The yearly report adds the rain up, so
// each line ends at that year's total; the clock is passed in.
import type { LineSpec } from "../chart/types";
import { yearReportPath } from "../reports/year";
import { strings } from "../strings";
import { axisTime, DAY_MS, yearSeries, yearsSince } from "./yearLines";

/** What this chart reads of /api/reports/year. */
export type YearRainDto = {
    cumulative_rain: readonly { day: string; total: number }[];
};

export type YearRain = { year: number; report: YearRainDto };

/** The yearly report of every year from the oldest record's to this one. */
export const rainYearsToFetch = (firstRecord: string | null, now: Date) =>
    yearsSince(firstRecord, now).map((year) => ({
        year,
        path: yearReportPath(year),
    }));

export function cumulativeRainSpec(
    years: readonly YearRain[],
    now: Date,
): LineSpec {
    return {
        kind: "line",
        title: strings.compare.cumulativeRain,
        unit: "mm",
        bucketMs: DAY_MS,
        dayOfYear: true,
        series: yearSeries(
            years.map(({ year, report }) => ({
                year,
                points: report.cumulative_rain.map(
                    ({ day, total }) => [axisTime(day), total] as const,
                ),
            })),
            "rain",
            now,
        ),
    };
}
