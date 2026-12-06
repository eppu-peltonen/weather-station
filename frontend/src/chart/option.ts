import {
    gridOption,
    isSparkline,
    type Layout,
    legendOption,
    titleOption,
} from "./layout";
import { heatOption, roseOption } from "./shapeOption";
import { bandOption, lineOption, timeTooltipOption } from "./timeOption";
import type { ChartSpec, Palette } from "./types";

const body = (spec: ChartSpec, p: Palette, l: Layout) => {
    switch (spec.kind) {
        case "line":
        case "bar":
            return {
                ...lineOption(spec, p, l),
                tooltip: timeTooltipOption(spec, p),
            };
        case "band":
            return {
                ...bandOption(spec, p, l),
                tooltip: timeTooltipOption(spec, p),
            };
        case "heat":
            return heatOption(spec, p, l);
        case "rose":
            return roseOption(spec, p);
    }
};

/** The ECharts option for a spec: structure and data; styling is in the theme. */
export const buildOption = (spec: ChartSpec, p: Palette, l: Layout) => ({
    title: titleOption(spec, l),
    legend: legendOption(spec, l),
    ...(spec.kind === "rose" ? {} : { grid: gridOption(spec, l) }),
    ...body(spec, p, l),
    ...(isSparkline(l) ? { tooltip: { show: false } } : {}),
});
