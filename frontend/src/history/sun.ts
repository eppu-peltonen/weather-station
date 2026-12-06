// Chart T9: solar radiation and the UV index as daily curves, in the sun measure.
import type { LineSpec } from "../chart/types";
import { strings } from "../strings";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const SUN_FIELDS = ["solar_radiation", "uv"];

/** The measure names of /api/meta that the sun chart is drawn from. */
const SUN_MEASURES = SUN_FIELDS;

/** Whether the station has ever recorded sun data; unknown meta counts as maybe. */
export const metaHasSun = (measures: readonly string[] | undefined) =>
    measures === undefined || SUN_MEASURES.some((m) => measures.includes(m));

export function sunSpec(dto: HistorySeriesDto): LineSpec {
    const s = strings.history.sun;
    return {
        kind: "line",
        title: s.title,
        unit: "W/m²",
        bucketMs: bucketMs(dto.bucket),
        series: [
            {
                name: s.radiation,
                measure: "sun",
                points: seriesPoints(dto, "solar_radiation"),
            },
            {
                name: s.uv,
                measure: "sun",
                points: seriesPoints(dto, "uv"),
                dash: "dashed",
                unitless: true,
                rightAxis: true,
            },
        ],
    };
}
