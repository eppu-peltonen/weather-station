// Chart T7: outdoor humidity; indoor humidity joins it, dashed, when asked.
import type { BandSpec, LineSpec, Series } from "../chart/types";
import { strings } from "../strings";
import { bandOf, hasBand } from "./band";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const humidityFields = (indoor: boolean) =>
    indoor ? ["humidity", "humidity_in"] : ["humidity"];

export function humiditySpec(
    dto: HistorySeriesDto,
    indoor = false,
): LineSpec | BandSpec {
    const s = strings.history.humidity;
    const indoorLine: Series = {
        name: s.indoor,
        measure: "humidity",
        points: seriesPoints(dto, "humidity_in"),
        dash: "dashed",
    };
    if (hasBand(dto)) {
        return {
            ...bandOf(dto, "humidity", "humidity", s.outdoor),
            title: s.title,
            unit: "%",
            overlay: indoor ? indoorLine : undefined,
        };
    }
    const outdoor: Series = {
        name: s.outdoor,
        measure: "humidity",
        points: seriesPoints(dto, "humidity"),
    };
    return {
        kind: "line",
        title: s.title,
        unit: "%",
        bucketMs: bucketMs(dto.bucket),
        series: indoor ? [outdoor, indoorLine] : [outdoor],
    };
}
