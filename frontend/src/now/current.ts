// The Nyt view's decisions: what /api/current says, as the texts the view shows.
import { formatValue } from "../format";
import { strings } from "../strings";

/** The response of /api/current, in display units. */
export type CurrentDto = {
    date: string;
    age_seconds: number;
    values: Record<string, number | null>;
    pressure_change_3h: number | null;
    since_rain_seconds: number | null;
    rain_month: number | null;
};

/** A record older than this many seconds is stale. */
export const STALE_AFTER_SECONDS = 15 * 60;

export type Tile = { key: string; label: string; value: string; note?: string };

export type NowModel = {
    temperature: string;
    feelsLike: string;
    tiles: Tile[];
    freshness: { text: string; stale: boolean };
};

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

function tiles(dto: CurrentDto): Tile[] {
    const v = dto.values;
    const s = strings.now;
    const sinceRain =
        dto.since_rain_seconds == null
            ? "–"
            : s.rainAgo(formatSpan(dto.since_rain_seconds));
    return [
        {
            key: "indoor",
            label: s.indoor,
            value: formatValue(v.temp_in_c, "°C"),
            note: formatValue(v.humidity_in, "%", 0),
        },
        {
            key: "humidity",
            label: s.humidity,
            value: formatValue(v.humidity, "%", 0),
        },
        {
            key: "wind",
            label: s.wind,
            value: formatValue(v.wind_speed, "m/s"),
            note: `${s.gust} ${formatValue(v.wind_gust, "m/s")}`,
        },
        {
            key: "pressure",
            label: s.pressure,
            value: formatValue(v.pressure, "hPa", 0),
        },
        {
            key: "rain",
            label: s.rainToday,
            value: formatValue(v.rain, "mm"),
            note: `${s.lastRain}: ${sinceRain}`,
        },
        {
            key: "rainMonth",
            label: s.rainMonth,
            value: formatValue(dto.rain_month, "mm"),
        },
    ];
}

/** Everything the view shows; `ageSeconds` is the record's age at this moment. */
export function buildNow(dto: CurrentDto, ageSeconds: number): NowModel {
    return {
        temperature: formatValue(dto.values.temp_c, "°C"),
        feelsLike: `${strings.now.feelsLike} ${formatValue(dto.values.feels_like, "°")}`,
        tiles: tiles(dto),
        freshness: freshness(ageSeconds),
    };
}
