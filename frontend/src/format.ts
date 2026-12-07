// Number, date and unit formatting for the Finnish UI.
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

const formatsFor = (timeZone: string) => ({
    parts: new Intl.DateTimeFormat("en-GB", {
        timeZone,
        weekday: "short",
        year: "numeric",
        day: "numeric",
        month: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }),
    day: new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }),
    offset: new Intl.DateTimeFormat("en-GB", {
        timeZone,
        timeZoneName: "longOffset",
    }),
});

// UTC only until the station's zone is known: signed-in pages set it before they render.
let formats = formatsFor("UTC");

/** Sets the zone every date and time here is in: the station's, an IANA name. */
export function setStationZone(timeZone: string): void {
    formats = formatsFor(timeZone);
}

function dateParts(date: Date): Record<string, string> {
    const parts: Record<string, string> = {};
    for (const p of formats.parts.formatToParts(date)) parts[p.type] = p.value;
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

/** A date like `ti 2.12.` in the station's zone. */
export function formatDate(date: Date): string {
    const p = dateParts(date);
    const weekday = WEEKDAYS[WEEKDAY_INDEX[p.weekday] ?? 0];
    return `${weekday} ${Number(p.day)}.${Number(p.month)}.`;
}

/** A day without its weekday or year, like `2.12.`, in the station's zone. */
export function formatDayMonth(date: Date): string {
    const p = dateParts(date);
    return `${Number(p.day)}.${Number(p.month)}.`;
}

/** A date with its year, like `ti 2.12.2026`, in the station's zone. */
export function formatDateWithYear(date: Date): string {
    return `${formatDate(date)}${dateParts(date).year}`;
}

/** A time like `klo 14.00` in the station's zone. */
export function formatTime(date: Date): string {
    const p = dateParts(date);
    return `klo ${Number(p.hour)}.${p.minute}`;
}

const DAY_MS = 24 * 3_600_000;

/** The station's calendar day of an instant, as `2026-12-02`. */
export function isoDayOf(date: Date): string {
    return formats.day.format(date);
}

/** How far the station's clock is ahead of UTC at an instant, in milliseconds. */
function offsetAt(instant: number): number {
    const name = formats.offset
        .formatToParts(new Date(instant))
        .find((p) => p.type === "timeZoneName")?.value;
    const match = /([+-])(\d{2}):(\d{2})/.exec(name ?? "");
    const sign = match?.[1] === "-" ? -1 : 1;
    const minutes = match ? Number(match[2]) * 60 + Number(match[3]) : 0;
    return sign * minutes * 60_000;
}

/**
 * The instant a station calendar day (`2026-12-02`) begins. Some zones change their clocks at
 * midnight: a skipped midnight starts the day at the change, a repeated one at its first time.
 */
export function startOfDay(isoDay: string): Date {
    const utcMidnight = Date.parse(`${isoDay}T00:00:00Z`);
    // Midnight read with the offset in force a day before and a day after.
    const midnightAt = (probe: number) =>
        new Date(utcMidnight - offsetAt(probe));
    const before = midnightAt(utcMidnight - DAY_MS);
    const after = midnightAt(utcMidnight + DAY_MS);
    if (after < before && isoDayOf(after) === isoDay) return after;
    return isoDayOf(before) === isoDay ? before : after;
}

/** The ISO day `days` after (or, negative, before) another, as `2026-12-02`. */
export function shiftDay(day: string, days: number): string {
    return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
        .toISOString()
        .slice(0, 10);
}

/** The station's clock hour of an instant, 0 to 23. */
export function hourOf(date: Date): number {
    return Number(dateParts(date).hour);
}

/** A whole hour like `klo 14.00`. */
export function formatHour(hour: number): string {
    return `klo ${hour}.00`;
}
