// The last 24 hours as /api/series returns them, and what the Nyt tiles draw from them.
import type { Point } from "../chart/types";

/** The raw-bucket response of /api/series: columns of time and one array per field. */
export type SeriesDto = {
    t: number[];
    fields: Record<string, { values?: (number | null)[] }>;
};

/** The station reports every 5 minutes; this is the raw bucket. */
export const RAW_BUCKET_MS = 5 * 60_000;
const DAY_MS = 24 * 3_600_000;

/** The query string of the last 24 hours up to the newest record, raw buckets. */
export function lastDayQuery(newest: Date, fields: string[]): string {
    const from = new Date(newest.getTime() - DAY_MS).toISOString();
    const to = new Date(newest.getTime() + RAW_BUCKET_MS).toISOString();
    return `/series?from=${from}&to=${to}&bucket=raw&fields=${fields.join(",")}`;
}

/** The newest record: when it was written and its value of one measure. */
export type Newest = { atMs: number; value: number | null };

/**
 * The 24 hours up to the newest record as points. The last point is always the newest
 * record's own value, so the line ends on the number the tile shows.
 */
export function sparkPoints(
    series: SeriesDto,
    field: string,
    newest: Newest,
): Point[] {
    const values = series.fields[field]?.values ?? [];
    const points: Point[] = [];
    for (const [i, t] of series.t.entries()) {
        if (t < newest.atMs) points.push([t, values[i] ?? null]);
    }
    points.push([newest.atMs, newest.value]);
    return points;
}
