import type { ChartHeight, ChartSpec } from "./types";

/** What the wrapper knows about where the chart is drawn. */
export type Layout = {
    height: ChartHeight;
    /** Wide enough to put labels on the lines instead of a legend. */
    wide: boolean;
};

const END_LABEL_SPACE = 96;
const LEGEND_SPACE = 32;
const TITLE_SPACE = 32;
const EDGE = 4;

export const isSparkline = (l: Layout) => l.height === "sparkline";

const seriesCount = (spec: ChartSpec) => {
    if (spec.kind === "rose") return spec.classes.length;
    return spec.kind === "line" || spec.kind === "bar" ? spec.series.length : 1;
};

/** Lines are labelled where there is room and listed in a legend otherwise. */
export const labelsOnLines = (spec: ChartSpec, l: Layout) =>
    !isSparkline(l) && spec.kind === "line" && l.wide && seriesCount(spec) > 1;

export const showsLegend = (spec: ChartSpec, l: Layout) =>
    !isSparkline(l) &&
    (spec.kind === "band" ||
        (seriesCount(spec) > 1 && !labelsOnLines(spec, l)));

export const titleOption = (spec: ChartSpec, l: Layout) =>
    isSparkline(l)
        ? { show: false }
        : { text: `${spec.title} (${spec.unit})`, left: 0, top: 0 };

/** The plot area, leaving room for the title, legend and line labels. */
export const gridOption = (spec: ChartSpec, l: Layout) =>
    isSparkline(l)
        ? { left: 0, right: 0, top: EDGE, bottom: EDGE }
        : {
              left: 0,
              right: labelsOnLines(spec, l) ? END_LABEL_SPACE : EDGE,
              top: TITLE_SPACE,
              bottom: showsLegend(spec, l) ? LEGEND_SPACE : EDGE,
              containLabel: true,
          };

export const legendOption = (spec: ChartSpec, l: Layout) => ({
    show: showsLegend(spec, l),
    bottom: 0,
    left: 0,
});
