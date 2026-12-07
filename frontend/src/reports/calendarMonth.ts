// A calendar month as the reports name it, `2026-11`.
import { shiftDay } from "../format";
import { strings } from "../strings";

/** The month `count` months after (or, negative, before) another. */
export function shiftMonth(month: string, count: number): string {
    const [year, number] = month.split("-").map(Number);
    return new Date(Date.UTC(year, number - 1 + count, 1))
        .toISOString()
        .slice(0, 7);
}

/** The first and last day of the month, as ISO days. */
export const monthDays = (month: string) => ({
    first: `${month}-01`,
    last: shiftDay(`${shiftMonth(month, 1)}-01`, -1),
});

/** A month like `marraskuu 2026`. */
export function monthTitle(month: string): string {
    const [year, number] = month.split("-").map(Number);
    return `${strings.reports.months[number - 1]} ${year}`;
}
