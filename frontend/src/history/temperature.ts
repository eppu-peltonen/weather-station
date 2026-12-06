// Chart T1: outdoor temperature with feels-like and dew point, from /api/series.
import type { LineSpec, Point, Series } from "../chart/types";
import { strings } from "../strings";
import { type BucketName, bucketMs } from "./range";

export const TEMPERATURE_FIELDS = ["temp_c", "feels_like", "dew_point"];

type FieldDto = { values?: (number | null)[]; mean?: (number | null)[] };

/** The response of /api/series: raw buckets carry `values`, coarser ones `mean`. */
export type HistorySeriesDto = {
    bucket: BucketName;
    t: number[];
    fields: Record<string, FieldDto>;
};

function points(dto: HistorySeriesDto, field: string): Point[] {
    const column = dto.fields[field];
    const values = column?.values ?? column?.mean ?? [];
    return dto.t.map((t, i): Point => [t, values[i] ?? null]);
}

/** The temperature line, with the two derived lines thinner, in the same hue and a different dash. */
export function temperatureSpec(dto: HistorySeriesDto): LineSpec {
    const s = strings.history.temperature;
    const line = (
        name: string,
        field: string,
        style: Pick<Series, "thin" | "dash">,
    ): Series => ({
        name,
        measure: "outdoor-temp",
        points: points(dto, field),
        ...style,
    });
    return {
        kind: "line",
        title: s.title,
        unit: "°C",
        bucketMs: bucketMs(dto.bucket),
        zeroLine: true,
        series: [
            line(s.temperature, "temp_c", {}),
            line(s.feelsLike, "feels_like", { thin: true, dash: "dashed" }),
            line(s.dewPoint, "dew_point", { thin: true, dash: "dotted" }),
        ],
    };
}
