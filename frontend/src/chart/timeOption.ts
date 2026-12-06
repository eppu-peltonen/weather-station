import { breakGaps } from "./gaps";
import { isSparkline, type Layout, labelsOnLines } from "./layout";
import { timeTooltip } from "./tooltip";
import type { BandSpec, LineSpec, Palette, Point, Series } from "./types";

const FILL = 0.2;
const invisible = { opacity: 0 };

const zeroLine = { silent: true, data: [{ yAxis: 0 }] };

/** Axes shared by every chart over time. */
export const timeAxes = (l: Layout, scale: boolean) => ({
    xAxis: { type: "time", show: !isSparkline(l) },
    yAxis: { type: "value", scale, show: !isSparkline(l) },
});

/** Hover shows a crosshair and one tooltip listing every series. */
export const timeTooltipOption = (spec: LineSpec | BandSpec, p: Palette) => ({
    trigger: "axis",
    confine: true,
    axisPointer: { type: "cross", label: { show: false } },
    formatter: timeTooltip(spec, p),
});

const THIN_WIDTH = 1;

const seriesLineStyle = (s: Series) =>
    s.thin || s.dash
        ? { width: s.thin ? THIN_WIDTH : undefined, type: s.dash ?? "solid" }
        : undefined;

export const lineOption = (spec: LineSpec, p: Palette, l: Layout) => ({
    ...timeAxes(l, spec.kind === "line"),
    series: spec.series.map((s, i) => ({
        name: s.name,
        type: spec.kind,
        color: p.measures[s.measure],
        showSymbol: false,
        lineStyle: seriesLineStyle(s),
        data:
            spec.kind === "line"
                ? breakGaps(s.points, spec.bucketMs)
                : s.points,
        endLabel: { show: labelsOnLines(spec, l), formatter: "{a}" },
        markLine: spec.zeroLine && i === 0 ? zeroLine : undefined,
    })),
});

const spread = (low: readonly Point[], high: readonly Point[]): Point[] => {
    const lows = new Map(low);
    return high.map(([t, v]) => {
        const base = lows.get(t);
        return [t, v === null || base == null ? null : v - base];
    });
};

/** A min–max band is two stacked areas, the first one invisible, under a mean line. */
export const bandOption = (spec: BandSpec, p: Palette, l: Layout) => {
    const color = p.measures[spec.measure];
    const gaps = (points: readonly Point[]) => breakGaps(points, spec.bucketMs);
    const edge = { type: "line", color, showSymbol: false, stack: "band" };
    return {
        ...timeAxes(l, true),
        series: [
            {
                ...edge,
                name: spec.names.low,
                data: gaps(spec.low),
                lineStyle: invisible,
                areaStyle: invisible,
            },
            {
                ...edge,
                name: spec.names.high,
                data: gaps(spread(spec.low, spec.high)),
                lineStyle: invisible,
                areaStyle: { opacity: FILL },
            },
            {
                type: "line",
                name: spec.names.mean,
                color,
                showSymbol: false,
                data: gaps(spec.mean),
                markLine: spec.zeroLine ? zeroLine : undefined,
            },
        ],
    };
};
