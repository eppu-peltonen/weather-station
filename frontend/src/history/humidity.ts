// Chart T7: outdoor humidity (indoor joins it in a later step).
import type { LineSpec } from "../chart/types";
import { strings } from "../strings";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const HUMIDITY_FIELDS = ["humidity"];

export function humiditySpec(dto: HistorySeriesDto): LineSpec {
    const s = strings.history.humidity;
    return {
        kind: "line",
        title: s.title,
        unit: "%",
        bucketMs: bucketMs(dto.bucket),
        series: [
            {
                name: s.outdoor,
                measure: "humidity",
                points: seriesPoints(dto, "humidity"),
            },
        ],
    };
}
