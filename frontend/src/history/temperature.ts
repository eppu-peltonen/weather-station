// Chart T1: outdoor temperature with feels-like and dew point, from /api/series; indoor
// temperature (T3) joins it when asked.
import type { BandSpec, LineSpec, Series, SeriesList } from "../chart/types";
import { strings } from "../strings";
import { bandOf, hasBand } from "./band";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

const TEMPERATURE_FIELDS = ["temp_c", "feels_like", "dew_point"];

export const temperatureFields = (indoor: boolean) =>
    indoor ? [...TEMPERATURE_FIELDS, "temp_in_c"] : TEMPERATURE_FIELDS;

/**
 * Raw: the temperature line, with the two derived lines thinner, in the same hue and a
 * different dash. From hourly buckets upward: the temperature's mean inside its min-max band.
 * Indoor is a dashed brown-grey line; on a raw chart it takes the dew point's place, as a
 * chart holds three series at most.
 */
export function temperatureSpec(
    dto: HistorySeriesDto,
    indoor = false,
): LineSpec | BandSpec {
    const s = strings.history.temperature;
    const indoorLine: Series = {
        name: s.indoor,
        measure: "indoor-temp",
        points: seriesPoints(dto, "temp_in_c"),
        dash: "dashed",
    };
    if (hasBand(dto)) {
        return {
            ...bandOf(dto, "temp_c", "outdoor-temp", s.temperature),
            title: s.title,
            unit: "°C",
            zeroLine: true,
            overlay: indoor ? indoorLine : undefined,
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
    const feelsLike = line(s.feelsLike, "feels_like", {
        thin: true,
        dash: "dashed",
    });
    const series: SeriesList = indoor
        ? [line(s.temperature, "temp_c", {}), feelsLike, indoorLine]
        : [
              line(s.temperature, "temp_c", {}),
              feelsLike,
              line(s.dewPoint, "dew_point", { thin: true, dash: "dotted" }),
          ];
    return {
        kind: "line",
        title: s.title,
        unit: "°C",
        bucketMs: bucketMs(dto.bucket),
        zeroLine: true,
        series,
    };
}
