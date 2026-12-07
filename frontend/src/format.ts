// Number, date and unit formatting for the Finnish UI.
const TIME_ZONE = "Europe/Helsinki";
const DASH = "–";
const KMH_PER_MS = 3.6;

export type Unit =
    | "°C"
    | "W/m²"
    | "%"
    | "hPa"
    | "m/s"
    | "km/h"
    | "mm"
    | "mm/h"
    | "°"
    | "kpl";

/** The decimals a value in this unit is shown with: counts are whole numbers. */
export function decimalsOf(unit: Unit): number {
    return unit === "kpl" ? 0 : 1;
}

const WEEKDAYS = ["su", "ma", "ti", "ke", "to", "pe", "la"];
const WEEKDAY_INDEX: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
};

const partsFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "short",
    year: "numeric",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

function dateParts(date: Date): Record<string, string> {
    const parts: Record<string, string> = {};
    for (const p of partsFormat.formatToParts(date)) parts[p.type] = p.value;
    return parts;
}

/** A number with a decimal comma. Null, undefined and NaN show as a dash. */
export function formatNumber(
    value: number | null | undefined,
    decimals = 1,
): string {
    if (value == null || !Number.isFinite(value)) return DASH;
    const text = value.toFixed(decimals).replace(".", ",");
    // Avoid "-0" and "-0,0".
    return Number(text.replace(",", ".")) === 0 ? text.replace("-", "") : text;
}

/** A number followed by its unit, e.g. `3,5 m/s`. A missing value is a dash alone. */
export function formatValue(
    value: number | null | undefined,
    unit: Unit,
    decimals = decimalsOf(unit),
): string {
    if (value == null || !Number.isFinite(value)) return DASH;
    const text = formatNumber(value, decimals);
    return unit === "°C" || unit === "°" || unit === "%"
        ? `${text}${unit === "%" ? " %" : unit}`
        : `${text} ${unit}`;
}

/** Converts km/h to m/s. */
export function kmhToMs(kmh: number): number {
    return kmh / KMH_PER_MS;
}

/** A date like `ti 2.12.` in Europe/Helsinki. */
export function formatDate(date: Date): string {
    const p = dateParts(date);
    const weekday = WEEKDAYS[WEEKDAY_INDEX[p.weekday] ?? 0];
    return `${weekday} ${Number(p.day)}.${Number(p.month)}.`;
}

/** A day without its weekday or year, like `2.12.`, in Europe/Helsinki. */
export function formatDayMonth(date: Date): string {
    const p = dateParts(date);
    return `${Number(p.day)}.${Number(p.month)}.`;
}

/** A date with its year, like `ti 2.12.2026`, in Europe/Helsinki. */
export function formatDateWithYear(date: Date): string {
    return `${formatDate(date)}${dateParts(date).year}`;
}

/** A time like `klo 14.00` in Europe/Helsinki. */
export function formatTime(date: Date): string {
    const p = dateParts(date);
    return `klo ${Number(p.hour)}.${p.minute}`;
}

const dayFormat = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

const offsetFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    timeZoneName: "longOffset",
});

/** The Helsinki calendar day of an instant, as `2026-12-02`. */
export function isoDayOf(date: Date): string {
    return dayFormat.format(date);
}

/** The instant a Helsinki calendar day (`2026-12-02`) begins. */
export function startOfDay(isoDay: string): Date {
    const utcMidnight = Date.parse(`${isoDay}T00:00:00Z`);
    // Clock changes happen at night after local midnight, so the offset half a day earlier is the one at midnight.
    const name = offsetFormat
        .formatToParts(new Date(utcMidnight - 12 * 3_600_000))
        .find((p) => p.type === "timeZoneName")?.value;
    const match = /([+-])(\d{2}):(\d{2})/.exec(name ?? "");
    const sign = match?.[1] === "-" ? -1 : 1;
    const minutes = match ? Number(match[2]) * 60 + Number(match[3]) : 0;
    return new Date(utcMidnight - sign * minutes * 60_000);
}

const DAY_MS = 24 * 3_600_000;

/** The ISO day `days` after (or, negative, before) another, as `2026-12-02`. */
export function shiftDay(day: string, days: number): string {
    return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
        .toISOString()
        .slice(0, 10);
}

/** The Helsinki clock hour of an instant, 0 to 23. */
export function hourOf(date: Date): number {
    return Number(dateParts(date).hour);
}

/** A whole hour like `klo 14.00`. */
export function formatHour(hour: number): string {
    return `klo ${hour}.00`;
}
