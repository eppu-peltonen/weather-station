// Chart T1: outdoor temperature with feels-like and dew point, from /api/series.
import type { LineSpec, Series } from "../chart/types";
import { strings } from "../strings";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const TEMPERATURE_FIELDS = ["temp_c", "feels_like", "dew_point"];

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
        points: seriesPoints(dto, field),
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
