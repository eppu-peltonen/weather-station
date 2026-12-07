import { formatDayMonth } from "../format";
import { colourOf, darken } from "./colour";
import { breakGaps } from "./gaps";
import { isSparkline, type Layout, labelsOnLines } from "./layout";
import { timeTooltip } from "./tooltip";
import type {
    BandSpec,
    LineSpec,
    Palette,
    Point,
    Series,
    Shade,
} from "./types";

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

const drawnAs = (spec: LineSpec, s: Series) => s.draw ?? spec.kind;

const seriesColour = (s: Series, p: Palette) =>
    s.darker ? darken(colourOf(s.measure, p)) : colourOf(s.measure, p);

/** One value axis, or a second one on the right when a series asks for it. */
const lineAxes = (spec: LineSpec, l: Layout) => {
    const shared = timeAxes(l, spec.kind === "line");
    // The library's own labels would name the year the shared days are placed in.
    const dayLabels = {
        formatter: (t: number) => formatDayMonth(new Date(t)),
    };
    const axes = spec.dayOfYear
        ? { ...shared, xAxis: { ...shared.xAxis, axisLabel: dayLabels } }
        : shared;
    if (!spec.series.some((s) => s.rightAxis)) return axes;
    const right = {
        ...axes.yAxis,
        position: "right",
        splitLine: { show: false },
    };
    return { ...axes, yAxis: [axes.yAxis, right] };
};

/** The shaded stretches, in the colour of the series they sit behind. */
const shadeArea = (shade: Shade | undefined, colour: string) =>
    shade && shade.spans.length > 0
        ? {
              silent: true,
              name: shade.name,
              itemStyle: { color: colour, opacity: FILL },
              data: shade.spans.map(([from, to]) => [
                  { xAxis: from },
                  { xAxis: to },
              ]),
          }
        : undefined;

export const lineOption = (spec: LineSpec, p: Palette, l: Layout) => ({
    ...lineAxes(spec, l),
    series: spec.series.map((s, i) => ({
        name: s.name,
        type: drawnAs(spec, s),
        color: seriesColour(s, p),
        yAxisIndex: s.rightAxis ? 1 : 0,
        showSymbol: false,
        lineStyle: seriesLineStyle(s),
        data:
            drawnAs(spec, s) === "line"
                ? breakGaps(s.points, spec.bucketMs)
                : s.points,
        endLabel: { show: labelsOnLines(spec, l), formatter: "{a}" },
        markLine: spec.zeroLine && i === 0 ? zeroLine : undefined,
        markArea:
            i === 0
                ? shadeArea(spec.shade, colourOf(spec.series[0].measure, p))
                : undefined,
    })),
});

const spread = (low: readonly Point[], high: readonly Point[]): Point[] => {
    const lows = new Map(low);
    return high.map(([t, v]) => {
        const base = lows.get(t);
        return [t, v === null || base == null ? null : v - base];
    });
};

const overlayLine = (s: Series, spec: BandSpec, p: Palette) => ({
    type: "line",
    name: s.name,
    color: seriesColour(s, p),
    showSymbol: false,
    lineStyle: seriesLineStyle(s),
    data: breakGaps(s.points, spec.bucketMs),
});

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
                markArea: shadeArea(spec.shade, color),
            },
            ...(spec.overlay ? [overlayLine(spec.overlay, spec, p)] : []),
        ],
    };
};
