// The days of /api/daily: what one row holds and which days a request asks for.
import { isoDayOf, shiftDay } from "./format";

/** One measure over one day. */
export type DailyField = {
    mean?: number | null;
    max?: number | null;
    total?: number | null;
};

/** One row of /api/daily. */
export type DailyDto = {
    day: string;
    /** How many observation rows the day has. A day without any has no row at all. */
    rows: number;
    incomplete: boolean;
    fields: Record<string, DailyField | undefined>;
};

/** The most days /api/daily answers with; a longer range shows its latest days. */
const MAX_DAYS = 1500;

/** The days the request asks for, both inclusive. */
export type DayRange = { from: string; to: string };

/** The days a window covers (its end is exclusive), at most what the API answers. */
export function dayRange(
    window: { from: Date; to: Date },
    maxDays = MAX_DAYS,
): DayRange {
    const to = isoDayOf(new Date(window.to.getTime() - 1));
    const from = isoDayOf(window.from);
    const earliest = shiftDay(to, 1 - maxDays);
    return { from: from < earliest ? earliest : from, to };
}

export const dailyPath = ({ from, to }: DayRange) =>
    `/daily?from=${from}&to=${to}`;
