// What a month's and a year's report share: the shape of one period and how its figures
// read. Takes and returns data.
import { formatDate, formatNumber, formatValue, startOfDay } from "../format";
import { strings } from "../strings";
import type { RecordDto } from "./records";

const s = strings.reports.period;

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

export const hasNoDays = (report: PeriodReportDto) =>
    report.days + report.incomplete_days === 0;

/** A sum or count of the complete days, which is missing, not 0, when there are none. */
const ofDays = (report: PeriodReportDto, value: number) =>
    report.days === 0 ? null : value;

/** The rain total, missing when the period has no complete days. */
export const rainTotalOf = (report: PeriodReportDto) =>
    ofDays(report, report.summary.rain_total);

export const dayText = (day: string) => formatDate(startOfDay(day));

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

export type IndicatorLabels = typeof s.indicators;

export function indicatorRows(
    report: PeriodReportDto,
    labels: IndicatorLabels = s.indicators,
): Item[] {
    const ind = report.indicators;
    const count = (value: number) => formatNumber(ofDays(report, value), 0);
    const day = (value: string | null) =>
        value ? dayText(value) : formatNumber(null);
    const values: Record<keyof IndicatorLabels, string> = {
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
    return (Object.keys(labels) as (keyof IndicatorLabels)[]).map((key) => ({
        key,
        label: labels[key],
        value: values[key],
    }));
}

/** One period as a row of a table that compares periods. */
export const periodCells = (report: PeriodReportDto) => ({
    days: formatNumber(report.days, 0),
    mean: formatValue(report.summary.temp_mean, "°C"),
    min: formatValue(report.summary.temp_min?.value, "°C"),
    max: formatValue(report.summary.temp_max?.value, "°C"),
    rain: formatValue(rainTotalOf(report), "mm"),
    rainDays: formatNumber(ofDays(report, report.indicators.rain_days), 0),
    frostDays: formatNumber(ofDays(report, report.indicators.frost_days), 0),
});
