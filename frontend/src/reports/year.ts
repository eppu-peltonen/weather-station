// The Vuosi decisions: which year the URL asks for, how it steps and how the year's report
// reads. Takes and returns data; the clock is passed in.
import type { LineSpec } from "../chart/types";
import { isoDayOf, startOfDay } from "../format";
import type { Window } from "../history/range";
import { strings } from "../strings";
import { type PeriodReportDto, periodCells } from "./period";
import type { RecordsDto } from "./records";
import type { ReportsSearch } from "./search";

const s = strings.reports.year;
const DAY_MS = 24 * 3_600_000;

/** The response of /api/reports/year. */
export type YearReportDto = PeriodReportDto & {
    /** The months that have days, oldest first. */
    months: PeriodReportDto[];
    records: RecordsDto;
    cumulative_rain: { day: string; total: number }[];
};

const yearOf = (date: Date) => Number(isoDayOf(date).slice(0, 4));

/** The URL's year; unset is the current one in Helsinki. */
export const resolveYear = (search: ReportsSearch, now: Date) =>
    search.year ?? yearOf(now);

/**
 * Where the arrows lead: null when there is nowhere to go, before the station's first
 * record (`first`) or after the current year. The current year is unset in the URL.
 */
export function yearSteps(year: number, first: string | null, now: Date) {
    const current = yearOf(now);
    const to = (target: number): ReportsSearch => ({
        tab: "vuosi",
        year: target === current ? undefined : target,
    });
    const oldest = first ? yearOf(new Date(first)) : null;
    return {
        back: oldest !== null && year <= oldest ? null : to(year - 1),
        forward: year >= current ? null : to(year + 1),
    };
}

export const yearReportPath = (year: number) => `/reports/year/${year}`;

export const yearWindow = (year: number): Window => ({
    from: startOfDay(`${year}-01-01`),
    to: startOfDay(`${year + 1}-01-01`),
});

export type MonthRow = ReturnType<typeof periodCells> & {
    key: string;
    month: string;
};

/** One row per month of the report, then the whole year's own figures. */
export const monthRows = (report: YearReportDto): MonthRow[] => [
    ...report.months.map((month) => ({
        key: month.period,
        month: strings.reports.months[Number(month.period.slice(5, 7)) - 1],
        ...periodCells(month),
    })),
    { key: report.period, month: s.total, ...periodCells(report) },
];

/** The year's rain adding up day by day. */
export const yearRainSpec = (report: YearReportDto): LineSpec => ({
    kind: "line",
    title: strings.history.rain.cumulative,
    unit: "mm",
    bucketMs: DAY_MS,
    series: [
        {
            name: report.period,
            measure: "rain",
            points: report.cumulative_rain.map(
                ({ day, total }) => [startOfDay(day).getTime(), total] as const,
            ),
        },
    ],
});
