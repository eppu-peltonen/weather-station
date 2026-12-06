// Chart T5: mean wind speed as a line, with the gusts as a lighter band above it.
import type { BandSpec, Point } from "../chart/types";
import { strings } from "../strings";
import { bucketMs } from "./range";
import { type HistorySeriesDto, seriesPoints } from "./series";

export const WIND_FIELDS = ["wind_speed", "wind_gust"];

/** The gust edge of the band: the strongest gust, never below the mean it sits on. */
export function gustEdge(
    mean: readonly Point[],
    gusts: readonly Point[],
): Point[] {
    return gusts.map(([t, gust], i): Point => {
        const base = mean[i]?.[1];
        if (gust === null || base == null) return [t, null];
        return [t, Math.max(gust, base)];
    });
}

export function windSpec(dto: HistorySeriesDto): BandSpec {
    const s = strings.history.wind;
    const mean = seriesPoints(dto, "wind_speed");
    return {
        kind: "band",
        title: s.title,
        unit: "m/s",
        measure: "wind",
        names: { low: s.mean, high: s.gust, mean: s.mean },
        bucketMs: bucketMs(dto.bucket),
        low: mean,
        high: gustEdge(mean, seriesPoints(dto, "wind_gust", "max")),
        mean,
    };
}
