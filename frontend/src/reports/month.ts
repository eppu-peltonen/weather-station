// The Kuukausi decisions: which month the URL asks for, how it steps and how the month's
// report and daily series read. Takes and returns data; the clock is passed in.
import {
    formatDate,
    formatNumber,
    formatValue,
    isoDayOf,
    shiftDay,
    startOfDay,
} from "../format";
import type { Window } from "../history/range";
import { type HistorySeriesDto, seriesPoints } from "../history/series";
import { strings } from "../strings";
import { monthDays, shiftMonth } from "./calendarMonth";
import type { RecordDto } from "./records";
import type { ReportsSearch } from "./search";

const s = strings.reports.month;

export type PeriodReportDto = {
    period: string;
    /** Complete days; only they count in the summary and indicators. */
    days: number;
    incomplete_days: number;
    snow_caveat: boolean;
    summary: {
        temp_mean: number | null;
        temp_max: RecordDto | null;
        temp_min: RecordDto | null;
        humidity_mean: number | null;
        wind_speed_mean: number | null;
        gust_max: RecordDto | null;
        pressure_mean: number | null;
        rain_total: number;
        wettest_day: RecordDto | null;
    };
    indicators: {
        frost_days: number;
        ice_days: number;
        hot_days: number;
        tropical_nights: number;
        rain_days: number;
        longest_dry_spell: RecordDto | null;
        longest_wet_spell: RecordDto | null;
        first_autumn_frost: string | null;
        last_spring_frost: string | null;
        effective_heat_sum: number;
        heating_degree_days: number;
    };
};

/** The response of /api/reports/month. */
export type MonthReportDto = PeriodReportDto & {
    earlier_years: PeriodReportDto[];
};

const monthOf = (date: Date) => isoDayOf(date).slice(0, 7);

/** The URL's month; unset is the current one in Helsinki. */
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

export const MONTH_SERIES_FIELDS = ["temp_c", "rain", "wind_gust", "pressure"];

export const hasNoDays = (report: PeriodReportDto) =>
    report.days + report.incomplete_days === 0;

/** A sum or count of the complete days, which is missing, not 0, when there are none. */
const ofDays = (report: PeriodReportDto, value: number) =>
    report.days === 0 ? null : value;

export const rainTotalOf = (report: PeriodReportDto) =>
    ofDays(report, report.summary.rain_total);

const dayText = (day: string) => formatDate(startOfDay(day));

export type Item = { key: string; label: string; value: string };

export function summaryTiles(report: PeriodReportDto): Item[] {
    const sum = report.summary;
    const dated = (label: string, record: RecordDto | null) =>
        record ? s.dated(label, dayText(record.date)) : label;
    const t = s.tiles;
    return [
        {
            key: "temp_mean",
            label: t.tempMean,
            value: formatValue(sum.temp_mean, "°C"),
        },
        {
            key: "temp_max",
            label: dated(t.tempMax, sum.temp_max),
            value: formatValue(sum.temp_max?.value, "°C"),
        },
        {
            key: "temp_min",
            label: dated(t.tempMin, sum.temp_min),
            value: formatValue(sum.temp_min?.value, "°C"),
        },
        {
            key: "rain_total",
            label: t.rainTotal,
            value: formatValue(rainTotalOf(report), "mm"),
        },
        {
            key: "wettest_day",
            label: dated(t.wettestDay, sum.wettest_day),
            value: formatValue(sum.wettest_day?.value, "mm"),
        },
        {
            key: "wind_mean",
            label: t.windMean,
            value: formatValue(sum.wind_speed_mean, "m/s"),
        },
        {
            key: "gust_max",
            label: dated(t.gustMax, sum.gust_max),
            value: formatValue(sum.gust_max?.value, "m/s"),
        },
        {
            key: "pressure_mean",
            label: t.pressureMean,
            value: formatValue(sum.pressure_mean, "hPa"),
        },
        {
            key: "humidity_mean",
            label: t.humidityMean,
            value: formatValue(sum.humidity_mean, "%", 0),
        },
    ];
}

function spellText(spell: RecordDto | null): string {
    if (!spell) return formatNumber(null);
    const until = spell.until ?? spell.date;
    const when =
        until === spell.date
            ? dayText(spell.date)
            : strings.reports.span(dayText(spell.date), dayText(until));
    return s.dated(strings.reports.days(spell.value), when);
}

export function indicatorRows(report: PeriodReportDto): Item[] {
    const ind = report.indicators;
    const labels = s.indicators;
    const count = (value: number) => formatNumber(ofDays(report, value), 0);
    const day = (value: string | null) =>
        value ? dayText(value) : formatNumber(null);
    const values: Record<keyof typeof labels, string> = {
        frost_days: count(ind.frost_days),
        ice_days: count(ind.ice_days),
        hot_days: count(ind.hot_days),
        tropical_nights: count(ind.tropical_nights),
        rain_days: count(ind.rain_days),
        longest_dry_spell: spellText(ind.longest_dry_spell),
        longest_wet_spell: spellText(ind.longest_wet_spell),
        first_autumn_frost: day(ind.first_autumn_frost),
        last_spring_frost: day(ind.last_spring_frost),
        effective_heat_sum: formatNumber(
            ofDays(report, ind.effective_heat_sum),
        ),
        heating_degree_days: formatNumber(
            ofDays(report, ind.heating_degree_days),
        ),
    };
    return (Object.keys(labels) as (keyof typeof labels)[]).map((key) => ({
        key,
        label: labels[key],
        value: values[key],
    }));
}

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

export type YearRow = {
    key: string;
    year: string;
    days: string;
    mean: string;
    min: string;
    max: string;
    rain: string;
    rainDays: string;
    frostDays: string;
};

/** The same month of earlier years, one row each, in the API's order (newest first). */
export const earlierRows = (report: MonthReportDto): YearRow[] =>
    report.earlier_years.map((year) => ({
        key: year.period,
        year: year.period.slice(0, 4),
        days: formatNumber(year.days, 0),
        mean: formatValue(year.summary.temp_mean, "°C"),
        min: formatValue(year.summary.temp_min?.value, "°C"),
        max: formatValue(year.summary.temp_max?.value, "°C"),
        rain: formatValue(rainTotalOf(year), "mm"),
        rainDays: formatNumber(ofDays(year, year.indicators.rain_days), 0),
        frostDays: formatNumber(ofDays(year, year.indicators.frost_days), 0),
    }));
