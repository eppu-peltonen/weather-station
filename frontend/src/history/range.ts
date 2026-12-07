// The Historia view's decisions: which span the URL asks for, how the arrows move it and
// what to fetch. Takes and returns data; the clock is passed in.

import { isoDayOf, shiftDay, startOfDay } from "../format";
import { PATTERN_MEASURES, type PatternMeasure } from "./patterns";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export const PRESETS = ["24h", "7d", "30d", "90d", "1y", "all"] as const;
type Preset = (typeof PRESETS)[number];
export type RangeKey = Preset | "custom";

const PRESET_SPAN_MS: Record<Preset, number> = {
    "24h": DAY_MS,
    "7d": 7 * DAY_MS,
    "30d": 30 * DAY_MS,
    "90d": 90 * DAY_MS,
    "1y": 365 * DAY_MS,
    all: 0,
};

/**
 * What the URL holds. `to` is where a preset range ends (an ISO instant; unset means now);
 * a custom range holds `from` and `to` as inclusive days.
 */
export type HistorySearch = {
    range?: RangeKey;
    from?: string;
    to?: string;
    /** Indoor series shown beside the outdoor ones; only ever `true`, off is unset. */
    indoor?: true;
    /** The Kuviot tab is open; the Historia tab is unset. */
    tab?: "kuviot";
    /** What the Kuviot calendar shows; unset is the default measure. */
    measure?: PatternMeasure;
};

/** A span of time, `to` exclusive. */
export type Window = { from: Date; to: Date };

/** The default when the URL says nothing. */
export const DEFAULT_RANGE: RangeKey = "7d";

const isDay = (v: unknown): v is string =>
    typeof v === "string" && ISO_DAY.test(v) && !Number.isNaN(Date.parse(v));

/** Reads the URL's search object once; anything malformed becomes "not set". */
export function parseSearch(raw: Record<string, unknown>): HistorySearch {
    const indoor = raw.indoor === true || raw.indoor === "true";
    return {
        ...parseRange(raw),
        indoor: indoor ? true : undefined,
        tab: raw.tab === "kuviot" ? "kuviot" : undefined,
        measure: (PATTERN_MEASURES as readonly unknown[]).includes(raw.measure)
            ? (raw.measure as PatternMeasure)
            : undefined,
    };
}

function parseRange(raw: Record<string, unknown>): HistorySearch {
    const range = (PRESETS as readonly unknown[]).includes(raw.range)
        ? (raw.range as RangeKey)
        : raw.range === "custom"
          ? "custom"
          : undefined;
    if (range === "custom") {
        return isDay(raw.from) && isDay(raw.to) && raw.from <= raw.to
            ? { range, from: raw.from, to: raw.to }
            : {};
    }
    const to =
        typeof raw.to === "string" && !Number.isNaN(Date.parse(raw.to))
            ? new Date(raw.to).toISOString()
            : undefined;
    return { range, to: range === "all" ? undefined : to };
}

const roundToMinute = (date: Date) =>
    new Date(Math.floor(date.getTime() / 60_000) * 60_000);

/**
 * The span the URL asks for. `firstMs` is the oldest record, needed only for "kaikki"; a
 * station without records has no window.
 */
export function resolveWindow(
    search: HistorySearch,
    now: Date,
    firstMs: number | null,
): Window | null {
    const range = search.range ?? DEFAULT_RANGE;
    if (range === "custom" && search.from && search.to) {
        const to = new Date(startOfDay(search.to).getTime() + DAY_MS);
        return { from: startOfDay(search.from), to };
    }
    const end = search.to ? new Date(search.to) : roundToMinute(now);
    const preset: Preset = range === "custom" ? "7d" : range;
    if (preset === "all") {
        return firstMs === null ? null : { from: new Date(firstMs), to: end };
    }
    return { from: new Date(end.getTime() - PRESET_SPAN_MS[preset]), to: end };
}

/** The range the buttons show as chosen. */
export const activeRange = (search: HistorySearch): RangeKey =>
    search.range ?? DEFAULT_RANGE;

const dayCount = (from: string, to: string) =>
    Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

/** Whether the arrows have anywhere to go: "kaikki" is the whole history already. */
export const canStep = (search: HistorySearch) => search.range !== "all";

/** Whether stepping forward would end after now. */
export const atNow = (window: Window, now: Date) =>
    window.to.getTime() >= roundToMinute(now).getTime();

/**
 * The search one range back (-1) or forward (+1). A preset moves by its own length; a
 * custom pair by its length in days. A preset that reaches now drops `to` from the URL.
 */
export function step(
    search: HistorySearch,
    window: Window,
    direction: -1 | 1,
    now: Date,
): HistorySearch {
    if (search.range === "custom" && search.from && search.to) {
        const days = dayCount(search.from, search.to) * direction;
        return {
            range: "custom",
            from: shiftDay(search.from, days),
            to: shiftDay(search.to, days),
        };
    }
    const span = window.to.getTime() - window.from.getTime();
    const end = new Date(window.to.getTime() + direction * span);
    return {
        range: search.range ?? DEFAULT_RANGE,
        to:
            end.getTime() >= roundToMinute(now).getTime()
                ? undefined
                : end.toISOString(),
    };
}

/** The search that shows the days `from` to `to`, both inclusive; one day by default. */
export const daySearch = (from: string, to = from): HistorySearch => ({
    range: "custom",
    from,
    to,
});

/** The search for a button: a preset ending now, or custom over the last week. */
export function selectRange(range: RangeKey, now: Date): HistorySearch {
    if (range !== "custom") return { range };
    const today = isoDayOf(now);
    return { range, from: shiftDay(today, -6), to: today };
}

/** Raw buckets of the 5 minute grid, hours, days and months as /api/series answers. */
export type BucketName = "raw" | "hour" | "day" | "month";

const BUCKET_MS: Record<BucketName, number> = {
    raw: 5 * 60_000,
    hour: HOUR_MS,
    day: DAY_MS,
    month: 31 * DAY_MS,
};

export const bucketMs = (bucket: BucketName) => BUCKET_MS[bucket];

/** The request for the window, at the given bucket or, by default, the one the server chooses. */
export function seriesPath(
    window: Window,
    fields: string[],
    bucket: BucketName | "auto" = "auto",
): string {
    const from = window.from.toISOString();
    const to = window.to.toISOString();
    return `/series?from=${from}&to=${to}&bucket=${bucket}&fields=${fields.join(",")}`;
}
