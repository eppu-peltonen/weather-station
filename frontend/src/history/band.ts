// From hourly buckets upward a chart is a mean line inside a min-to-max band.
import type { BandSpec } from "../chart/types";
import type { Measure } from "../tokens";
import { strings } from "../strings";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

/** Raw observations are drawn as they are; every coarser bucket has min, mean and max. */
export const hasBand = (dto: HistorySeriesDto) => dto.bucket !== "raw";

/** The band of one field; `meanName` is what the line in the middle is called. */
export const bandOf = (
    dto: HistorySeriesDto,
    field: string,
    measure: Measure,
    meanName: string,
): Pick<
    BandSpec,
    "kind" | "measure" | "names" | "low" | "high" | "mean" | "bucketMs"
> => ({
    kind: "band",
    measure,
    names: {
        low: strings.history.min,
        high: strings.history.max,
        mean: meanName,
    },
    low: seriesPoints(dto, field, "min"),
    high: seriesPoints(dto, field, "max"),
    mean: seriesPoints(dto, field, "mean"),
    bucketMs: bucketMs(dto.bucket),
});
