// The pressure trend: a 3 hour change in hPa as a closed set of three states.
export type Trend = "rising" | "steady" | "falling";

/** A change of at least this many hPa in 3 hours is rising or falling. */
export const TREND_THRESHOLD_HPA = 1;

/** The trend of a 3 hour change; a missing change has no trend. */
export function pressureTrend(change: number | null): Trend | null {
    if (change == null || !Number.isFinite(change)) return null;
    if (change >= TREND_THRESHOLD_HPA) return "rising";
    if (change <= -TREND_THRESHOLD_HPA) return "falling";
    return "steady";
}
