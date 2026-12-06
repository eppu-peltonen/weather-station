// Chart T7: outdoor humidity (indoor joins it in a later step).
import type { BandSpec, LineSpec } from "../chart/types";
import { strings } from "../strings";
import { bandOf, hasBand } from "./band";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const HUMIDITY_FIELDS = ["humidity"];

export function humiditySpec(dto: HistorySeriesDto): LineSpec | BandSpec {
    const s = strings.history.humidity;
    if (hasBand(dto)) {
        return {
            ...bandOf(dto, "humidity", "humidity", s.outdoor),
            title: s.title,
            unit: "%",
        };
    }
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
