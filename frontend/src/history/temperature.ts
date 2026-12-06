// Chart T1: outdoor temperature with feels-like and dew point, from /api/series.
import type { BandSpec, LineSpec, Series } from "../chart/types";
import { strings } from "../strings";
import { bandOf, hasBand } from "./band";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const TEMPERATURE_FIELDS = ["temp_c", "feels_like", "dew_point"];

/**
 * Raw: the temperature line, with the two derived lines thinner, in the same hue and a
 * different dash. From hourly buckets upward: the temperature's mean inside its min-max band.
 */
export function temperatureSpec(dto: HistorySeriesDto): LineSpec | BandSpec {
    const s = strings.history.temperature;
    if (hasBand(dto)) {
        return {
            ...bandOf(dto, "temp_c", "outdoor-temp", s.temperature),
            title: s.title,
            unit: "°C",
            zeroLine: true,
        };
    }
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
