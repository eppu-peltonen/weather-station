// The Kuukausi decisions: which month the URL asks for, how it steps and how the month's
// report and daily series read. Takes and returns data; the clock is passed in.
import { formatValue, isoDayOf, shiftDay, startOfDay } from "../format";
import type { Window } from "../history/range";
import { type HistorySeriesDto, seriesPoints } from "../history/series";
import { strings } from "../strings";
import { monthDays, shiftMonth } from "./calendarMonth";
import {
    dayText,
    indicatorRows,
    type PeriodReportDto,
    periodCells,
} from "./period";
import type { ReportsSearch } from "./search";

const s = strings.reports.month;

/** The response of /api/reports/month. */
export type MonthReportDto = PeriodReportDto & {
    earlier_years: PeriodReportDto[];
};

const monthOf = (date: Date) => isoDayOf(date).slice(0, 7);

/** The URL's month; unset is the current one in the station's zone. */
export const resolveMonth = (search: ReportsSearch, now: Date) =>
    search.period ?? monthOf(now);

/**
 * Where the arrows lead: null when there is nowhere to go, before the station's first
 * record (`first`) or after the current month. The current month is unset in the URL.
 */
export function monthSteps(month: string, first: string | null, now: Date) {
    const current = monthOf(now);
    const to = (target: string): ReportsSearch => ({
        tab: "kuukausi",
        period: target === current ? undefined : target,
    });
    const oldest = first ? monthOf(new Date(first)) : null;
    return {
        back:
            oldest !== null && month <= oldest
                ? null
                : to(shiftMonth(month, -1)),
        forward: month >= current ? null : to(shiftMonth(month, 1)),
    };
}

export const monthReportPath = (month: string) => `/reports/month/${month}`;

export function monthWindow(month: string): Window {
    return {
        from: startOfDay(`${month}-01`),
        to: startOfDay(`${shiftMonth(month, 1)}-01`),
    };
}

const INDICATOR_LABELS = {
    ...strings.reports.period.indicators,
    ...s.frostIndicators,
};

/** The indicators, with the frost days named as this month's. */
export const monthIndicatorRows = (report: PeriodReportDto) =>
    indicatorRows(report, INDICATOR_LABELS);

export const MONTH_SERIES_FIELDS = ["temp_c", "rain", "wind_gust", "pressure"];

export type DayRow = {
    key: string;
    day: string;
    min: string;
    mean: string;
    max: string;
    rain: string;
    gust: string;
    pressure: string;
};

/**
 * One row per day of the month up to today, from the day buckets of /api/series; a day
 * without records is a row of dashes.
 */
export function dailyRows(
    dto: HistorySeriesDto,
    month: string,
    now: Date,
): DayRow[] {
    const column = (field: string, statistic?: "min" | "mean" | "max") =>
        new Map(
            seriesPoints(dto, field, statistic).map(([t, v]) => [
                isoDayOf(new Date(t)),
                v,
            ]),
        );
    const min = column("temp_c", "min");
    const mean = column("temp_c");
    const max = column("temp_c", "max");
    const rain = column("rain");
    const gust = column("wind_gust", "max");
    const pressure = column("pressure");
    const incomplete = new Set(
        dto.t
            .filter((_, i) => dto.incomplete?.[i])
            .map((t) => isoDayOf(new Date(t))),
    );
    const { first, last } = monthDays(month);
    const today = isoDayOf(now);
    const rows: DayRow[] = [];
    for (let day = first; day <= last && day <= today; day = shiftDay(day, 1)) {
        rows.push({
            key: day,
            day: incomplete.has(day)
                ? s.incompleteDay(dayText(day))
                : dayText(day),
            min: formatValue(min.get(day), "°C"),
            mean: formatValue(mean.get(day), "°C"),
            max: formatValue(max.get(day), "°C"),
            rain: formatValue(rain.get(day), "mm"),
            gust: formatValue(gust.get(day), "m/s"),
            pressure: formatValue(pressure.get(day), "hPa"),
        });
    }
    return rows;
}

export type YearRow = ReturnType<typeof periodCells> & {
    key: string;
    year: string;
};

/** The same month of earlier years, one row each, in the API's order (newest first). */
export const earlierRows = (report: MonthReportDto): YearRow[] =>
    report.earlier_years.map((year) => ({
        key: year.period,
        year: year.period.slice(0, 4),
        ...periodCells(year),
    }));
