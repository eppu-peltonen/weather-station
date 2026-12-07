// The response of /api/series and how to read a column of it.
import type { Point } from "../chart/types";
import type { BucketName } from "./range";

type FieldDto = {
    values?: (number | null)[];
    min?: (number | null)[];
    mean?: (number | null)[];
    max?: (number | null)[];
};

/** Raw buckets carry `values`, coarser ones `min`, `mean` and `max`. */
export type HistorySeriesDto = {
    bucket: BucketName;
    t: number[];
    fields: Record<string, FieldDto>;
    /** Day buckets only: which days lack too many records to be complete. */
    incomplete?: boolean[];
};

export const EMPTY_SERIES: HistorySeriesDto = {
    bucket: "raw",
    t: [],
    fields: {},
};

/** A field's points: `values` where the response has them, else the named statistic. */
export function seriesPoints(
    dto: HistorySeriesDto,
    field: string,
    statistic: "min" | "mean" | "max" = "mean",
): Point[] {
    const column = dto.fields[field];
    const values = column?.values ?? column?.[statistic] ?? [];
    return dto.t.map((t, i): Point => [t, values[i] ?? null]);
}
