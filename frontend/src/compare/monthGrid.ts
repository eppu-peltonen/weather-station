// Chart C3: mean temperature and rain total of every month, months down and years across.
// The figures are the yearly report's months, which are built like the monthly report.
import type { HeatSpec } from "../chart/types";
import { monthTitle } from "../reports/calendarMonth";
import { type PeriodReportDto, rainTotalOf } from "../reports/period";
import { strings } from "../strings";

/** What this chart reads of /api/reports/year. */
export type YearMonthsDto = {
    /** Only the months that have days. */
    months: readonly PeriodReportDto[];
};

export type YearMonths = { year: number; report: YearMonthsDto };

const MEASURES = {
    temperature: {
        title: strings.compare.monthlyTemperature,
        unit: "°C",
        scale: "temperature",
        figureOf: (month: PeriodReportDto) => month.summary.temp_mean,
    },
    rain: {
        title: strings.compare.monthlyRain,
        unit: "mm",
        scale: "rain",
        figureOf: rainTotalOf,
    },
} as const;

/** One cell per month; a month with incomplete days is hatched. */
export function monthGridSpec(
    years: readonly YearMonths[],
    measure: keyof typeof MEASURES,
): HeatSpec {
    const { title, unit, scale, figureOf } = MEASURES[measure];
    const months = years.flatMap(({ report }, column) =>
        report.months.map((month) => ({
            month,
            at: [column, Number(month.period.slice(5, 7)) - 1] as const,
        })),
    );
    return {
        kind: "heat",
        title,
        unit,
        scale,
        columns: years.map(({ year }) => String(year)),
        rows: strings.reports.months,
        cells: months.map(({ month, at }) => [...at, figureOf(month)]),
        hatched: months
            .filter(({ month }) => month.incomplete_days > 0)
            .map(({ at }) => at),
        cellName: (column, row) =>
            monthTitle(
                `${years[column].year}-${String(row + 1).padStart(2, "0")}`,
            ),
        showValues: true,
    };
}
