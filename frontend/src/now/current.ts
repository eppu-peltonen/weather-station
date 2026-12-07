// The Nyt view's decisions: what /api/current says, as the texts the view shows.
import type { Point } from "../chart/types";
import { formatTime, formatValue, type Unit } from "../format";
import { strings } from "../strings";
import type { Measure } from "../tokens";
import { type SeriesDto, sparkPoints } from "./series";
import { pressureTrend } from "./trend";
import { windDirection10 } from "./windDirection";

type Extreme = { value: number; at: string };

/** The response of /api/current, in display units. */
export type CurrentDto = {
    date: string;
    age_seconds: number;
    values: Record<string, number | null>;
    today?: Record<string, { min: Extreme | null; max: Extreme | null }>;
    pressure_change_3h: number | null;
    since_rain_seconds: number | null;
    rain_month: number | null;
};

/** A record older than this many seconds is stale. */
export const STALE_AFTER_SECONDS = 15 * 60;

/** The last 24 hours of one measure, ending on the tile's own value. */
export type Spark = {
    name: string;
    measure: Measure;
    unit: Unit;
    points: Point[];
};

/** The compass: the 10 minute mean direction (null when unknown) and the day's strongest gust. */
export type Compass = { degrees: number | null; label: string; gust: string };

export type Tile = {
    key: string;
    label: string;
    value: string;
    note?: string;
    /** Today's lowest and highest value, with their times. */
    extremes?: string;
    /** Pressure only: the 3 hour change as an arrow and a word. */
    trend?: string;
    spark?: Spark;
    compass?: Compass;
};

export type NowModel = {
    temperature: string;
    feelsLike: string;
    tiles: Tile[];
    freshness: { text: string; stale: boolean };
};

const OUTDOOR_SPARK_FIELDS = [
    "humidity",
    "wind_speed",
    "pressure",
    "rain",
    "wind_dir",
];

/** The /api/series fields the tiles draw; indoor only when `indoor` says the view shows it. */
export const sparkFields = (indoor: boolean) =>
    indoor ? ["temp_in_c", ...OUTDOOR_SPARK_FIELDS] : OUTDOOR_SPARK_FIELDS;

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/** A span as `5 min`, `3 h` or `2 vrk`; shorter than a minute is `0 min`. */
export function formatSpan(seconds: number): string {
    const minutes = Math.max(0, Math.floor(seconds / SECONDS_PER_MINUTE));
    if (minutes < MINUTES_PER_HOUR) return `${minutes} min`;
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    if (hours < HOURS_PER_DAY) return `${hours} h`;
    return `${Math.floor(hours / HOURS_PER_DAY)} vrk`;
}

function freshness(ageSeconds: number): NowModel["freshness"] {
    const stale = ageSeconds > STALE_AFTER_SECONDS;
    const updated =
        ageSeconds < SECONDS_PER_MINUTE
            ? strings.now.updatedJustNow
            : strings.now.updated(formatSpan(ageSeconds));
    return { text: stale ? `${strings.now.stale} ${updated}` : updated, stale };
}

/** What a tile draws: its measure's field, colour, unit and decimals. */
type Shape = { field: string; measure: Measure; unit: Unit; decimals: number };

function extremesText(dto: CurrentDto, shape: Shape): string | undefined {
    const today = dto.today?.[shape.field];
    if (!today) return undefined;
    const one = (e: Extreme | null) =>
        e
            ? `${formatValue(e.value, shape.unit, shape.decimals)} ${formatTime(new Date(e.at))}`
            : "–";
    return strings.now.extremes(one(today.min), one(today.max));
}

function spark(
    dto: CurrentDto,
    series: SeriesDto | null,
    name: string,
    shape: Shape,
): Spark | undefined {
    if (!series) return undefined;
    const newest = {
        atMs: Date.parse(dto.date),
        value: dto.values[shape.field] ?? null,
    };
    return {
        name,
        measure: shape.measure,
        unit: shape.unit,
        points: sparkPoints(series, shape.field, newest),
    };
}

function compass(dto: CurrentDto, series: SeriesDto | null): Compass {
    const degrees = series
        ? windDirection10(series, Date.parse(dto.date))
        : null;
    const gust = dto.today?.wind_gust?.max;
    return {
        degrees,
        label:
            degrees == null
                ? strings.now.windDirectionUnknown
                : strings.now.windDirection(degrees),
        gust: gust
            ? `${strings.now.gustToday} ${formatValue(gust.value, "m/s")} ${formatTime(new Date(gust.at))}`
            : `${strings.now.gustToday} –`,
    };
}

function trendText(change: number | null): string | undefined {
    const trend = pressureTrend(change);
    if (!trend) return undefined;
    return `${strings.now.trend[trend]} (${strings.now.trendSpan})`;
}

function tiles(dto: CurrentDto, series: SeriesDto | null): Tile[] {
    const v = dto.values;
    const s = strings.now;
    const sinceRain =
        dto.since_rain_seconds == null
            ? "–"
            : s.rainAgo(formatSpan(dto.since_rain_seconds));
    const indoor: Shape = {
        field: "temp_in_c",
        measure: "indoor-temp",
        unit: "°C",
        decimals: 1,
    };
    const humidity: Shape = {
        field: "humidity",
        measure: "humidity",
        unit: "%",
        decimals: 0,
    };
    const wind: Shape = {
        field: "wind_speed",
        measure: "wind",
        unit: "m/s",
        decimals: 1,
    };
    const pressure: Shape = {
        field: "pressure",
        measure: "pressure",
        unit: "hPa",
        decimals: 0,
    };
    const rain: Shape = {
        field: "rain",
        measure: "rain",
        unit: "mm",
        decimals: 1,
    };
    return [
        {
            key: "indoor",
            label: s.indoor,
            value: formatValue(v.temp_in_c, "°C"),
            note: formatValue(v.humidity_in, "%", 0),
            extremes: extremesText(dto, indoor),
            spark: spark(dto, series, s.indoor, indoor),
        },
        {
            key: "humidity",
            label: s.humidity,
            value: formatValue(v.humidity, "%", 0),
            extremes: extremesText(dto, humidity),
            spark: spark(dto, series, s.humidity, humidity),
        },
        {
            key: "wind",
            label: s.wind,
            value: formatValue(v.wind_speed, "m/s"),
            note: `${s.gust} ${formatValue(v.wind_gust, "m/s")}`,
            extremes: extremesText(dto, wind),
            spark: spark(dto, series, s.wind, wind),
            compass: compass(dto, series),
        },
        {
            key: "pressure",
            label: s.pressure,
            value: formatValue(v.pressure, "hPa", 0),
            extremes: extremesText(dto, pressure),
            trend: trendText(dto.pressure_change_3h),
            spark: spark(dto, series, s.pressure, pressure),
        },
        {
            key: "rain",
            label: s.rainToday,
            value: formatValue(v.rain, "mm"),
            note: `${s.lastRain}: ${sinceRain}`,
            spark: spark(dto, series, s.rainToday, rain),
        },
        {
            key: "rainMonth",
            label: s.rainMonth,
            value: formatValue(dto.rain_month, "mm"),
        },
    ];
}

/**
 * Everything the view shows; `ageSeconds` is the record's age at this moment and
 * `series` the last 24 hours, null while it is not loaded. The indoor tile shows only when
 * `indoor` says /api/meta lists the indoor readings (see metaHasIndoor).
 */
export function buildNow(
    dto: CurrentDto,
    ageSeconds: number,
    series: SeriesDto | null = null,
    indoor = true,
): NowModel {
    return {
        temperature: formatValue(dto.values.temp_c, "°C"),
        feelsLike: `${strings.now.feelsLike} ${formatValue(dto.values.feels_like, "°")}`,
        tiles: tiles(dto, series).filter((t) => indoor || t.key !== "indoor"),
        freshness: freshness(ageSeconds),
    };
}
