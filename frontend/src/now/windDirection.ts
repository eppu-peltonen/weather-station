// The wind direction the compass points at: the mean of the last 10 minutes.
import type { SeriesDto } from "./series";

const AVERAGE_MS = 10 * 60_000;

/**
 * The vector mean of the wind directions in the 10 minutes up to `atMs`, in degrees
 * [0, 360); null when none was measured. Plain averaging would put 350° and 10° at 180°.
 */
export function windDirection10(
    series: SeriesDto,
    atMs: number,
): number | null {
    const values = series.fields.wind_dir?.values ?? [];
    let sin = 0;
    let cos = 0;
    let count = 0;
    for (const [i, t] of series.t.entries()) {
        const v = values[i];
        if (v == null || t > atMs || t <= atMs - AVERAGE_MS) continue;
        sin += Math.sin((v * Math.PI) / 180);
        cos += Math.cos((v * Math.PI) / 180);
        count++;
    }
    if (count === 0) return null;
    const deg = (Math.atan2(sin, cos) * 180) / Math.PI;
    return Math.round(deg + 360) % 360;
}
