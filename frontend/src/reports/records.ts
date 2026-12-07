// The Ennätykset decisions: which scope the URL asks for, what to fetch and how each record
// of /api/records reads. Takes and returns data; the clock is passed in.
import {
    formatDateWithYear,
    formatNumber,
    formatTime,
    formatValue,
    isoDayOf,
    startOfDay,
    type Unit,
} from "../format";
import { strings } from "../strings";
import { monthDays, monthTitle } from "./calendarMonth";

const s = strings.reports.records;

export const SCOPES = ["all", "year", "month"] as const;
export type Scope = (typeof SCOPES)[number];

/** What the URL holds; the all-time scope is unset. */
export type RecordsSearch = {
    scope?: "year" | "month";
    year?: number;
    month?: number;
};

/** The scope with its year or month always set. */
export type RecordsQuery =
    | { scope: "all" }
    | { scope: "year"; year: number }
    | { scope: "month"; month: number };

export const integerIn = (raw: unknown, min: number, max: number) => {
    const value = Number(raw);
    return Number.isInteger(value) && value >= min && value <= max
        ? value
        : undefined;
};

/** Reads the URL's search object once; anything malformed becomes "not set". */
export function parseSearch(raw: Record<string, unknown>): RecordsSearch {
    if (raw.scope === "year") {
        return { scope: "year", year: integerIn(raw.year, 1, 9999) };
    }
    if (raw.scope === "month") {
        return { scope: "month", month: integerIn(raw.month, 1, 12) };
    }
    return {};
}

/** The URL's scope; an unset year or month is the current one in the station's zone. */
export function resolveQuery(search: RecordsSearch, now: Date): RecordsQuery {
    const today = isoDayOf(now);
    switch (search.scope) {
        case "year":
            return {
                scope: "year",
                year: search.year ?? Number(today.slice(0, 4)),
            };
        case "month":
            return {
                scope: "month",
                month: search.month ?? Number(today.slice(5, 7)),
            };
        default:
            return { scope: "all" };
    }
}

/** The years to choose from, newest first: the station's history and the chosen year. */
export function yearOptions(
    first: string | null,
    selected: number,
    now: Date,
): number[] {
    const yearOf = (date: Date) => Number(isoDayOf(date).slice(0, 4));
    const newest = yearOf(now);
    const oldest = first ? yearOf(new Date(first)) : newest;
    const years = new Set([selected]);
    for (let year = oldest; year <= newest; year++) years.add(year);
    return [...years].sort((a, b) => b - a);
}

export const recordsPath = (query: RecordsQuery) =>
    `/records?${new URLSearchParams(
        Object.entries(query).map(([key, value]) => [key, String(value)]),
    )}`;

/**
 * One record of /api/records. `date` is a day, or a month (`2026-11`) for the wettest month;
 * `at` is the instant of a point record in epoch milliseconds, `until` a dry spell's last day.
 */
export type RecordDto = {
    value: number;
    date: string;
    at?: number;
    until?: string;
};

const KINDS = [
    "temp_max",
    "temp_min",
    "daily_swing",
    "wettest_day",
    "wettest_month",
    "gust_max",
    "pressure_max",
    "pressure_min",
    "dry_spell",
] as const;
type Kind = (typeof KINDS)[number];

export type RecordsDto = Record<Kind, RecordDto | null>;

/** The unit of each record's value; the dry spell counts days. */
const UNITS: Record<Exclude<Kind, "dry_spell">, Unit> = {
    temp_max: "°C",
    temp_min: "°C",
    daily_swing: "°C",
    wettest_day: "mm",
    wettest_month: "mm",
    gust_max: "m/s",
    pressure_max: "hPa",
    pressure_min: "hPa",
};

/** When a record was set, and the days (both inclusive) that show it in Historia. */
export type When = { text: string; from: string; to: string };

export type RecordRow = {
    key: Kind;
    label: string;
    value: string;
    /** Null when there is no such record. */
    when: When | null;
};

const dayText = (day: string) => formatDateWithYear(startOfDay(day));

function monthWhen(month: string): When {
    const { first, last } = monthDays(month);
    return { text: monthTitle(month), from: first, to: last };
}

function whenOf(kind: Kind, record: RecordDto): When {
    if (kind === "wettest_month") return monthWhen(record.date);
    const from = record.date;
    const to = record.until ?? from;
    if (to !== from) {
        const text = strings.reports.span(dayText(from), dayText(to));
        return { text, from, to };
    }
    const time =
        record.at === undefined ? "" : ` ${formatTime(new Date(record.at))}`;
    return { text: `${dayText(from)}${time}`, from, to };
}

/** A record's value with its unit; a missing one is a dash. */
export const formatRecordValue = (kind: Kind, value: number | undefined) =>
    kind === "dry_spell"
        ? value === undefined
            ? formatNumber(null)
            : strings.reports.days(value)
        : formatValue(value, UNITS[kind]);

/** One row per kind of record, in a fixed order. */
export const recordRows = (dto: RecordsDto): RecordRow[] =>
    KINDS.map((kind) => {
        const record = dto[kind];
        return {
            key: kind,
            label: s.kinds[kind],
            value: formatRecordValue(kind, record?.value),
            when: record ? whenOf(kind, record) : null,
        };
    });

/** Whether the scope has no record at all. */
export const hasNoRecords = (dto: RecordsDto) =>
    KINDS.every((kind) => dto[kind] === null);
