// Number, date and unit formatting for the Finnish UI.
const TIME_ZONE = "Europe/Helsinki";
const DASH = "–";
const KMH_PER_MS = 3.6;

export type Unit = "°C" | "%" | "hPa" | "m/s" | "km/h" | "mm" | "mm/h" | "°";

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
    decimals = 1,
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

/** A time like `klo 14.00` in Europe/Helsinki. */
export function formatTime(date: Date): string {
    const p = dateParts(date);
    return `klo ${Number(p.hour)}.${p.minute}`;
}
