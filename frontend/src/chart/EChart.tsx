import { BarChart, HeatmapChart, LineChart } from "echarts/charts";
import {
    GridComponent,
    LegendComponent,
    MarkAreaComponent,
    MarkLineComponent,
    PolarComponent,
    TitleComponent,
    TooltipComponent,
    VisualMapComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import langFI from "echarts/i18n/langFI-obj";
import { CanvasRenderer } from "echarts/renderers";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { currentTheme, subscribeTheme } from "../theme";
import { buildOption } from "./option";
import { readPalette } from "./palette";
import { buildTheme } from "./theme";
import {
    type ChartHeight,
    type ChartSpec,
    chartHeights,
    type Palette,
} from "./types";

echarts.use([
    BarChart,
    HeatmapChart,
    LineChart,
    GridComponent,
    LegendComponent,
    MarkAreaComponent,
    MarkLineComponent,
    PolarComponent,
    TitleComponent,
    TooltipComponent,
    VisualMapComponent,
    CanvasRenderer,
]);
echarts.registerLocale(
    "FI",
    langFI as Parameters<typeof echarts.registerLocale>[1],
);

type Props = {
    spec: ChartSpec;
    height: ChartHeight;
    group?: string;
    onSelect?: (column: number, row: number) => void;
};
type Instance = { chart: echarts.ECharts; palette: Palette };

const Canvas = ({ spec, height, group, onSelect }: Props) => {
    const selectRef = useRef(onSelect);
    selectRef.current = onSelect;
    const host = useRef<HTMLDivElement>(null);
    const [instance, setInstance] = useState<Instance | null>(null);
    const [wide, setWide] = useState(true);

    useEffect(() => {
        const element = host.current;
        if (!element) return;
        const palette = readPalette(element);
        const chart = echarts.init(element, buildTheme(palette), {
            locale: "FI",
        });
        if (group) {
            chart.group = group;
            echarts.connect(group);
        }
        chart.on("click", (params) => {
            const cell = (params as { value?: unknown }).value;
            if (Array.isArray(cell)) selectRef.current?.(cell[0], cell[1]);
        });
        setInstance({ chart, palette });
        return () => chart.dispose();
    }, [group]);

    useEffect(() => {
        const element = host.current;
        if (!element || !instance) return;
        const observer = new ResizeObserver(() => {
            instance.chart.resize();
            setWide(element.clientWidth >= instance.palette.labelWidth);
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [instance]);

    useEffect(() => {
        if (!instance) return;
        instance.chart.setOption(
            buildOption(spec, instance.palette, { height, wide }),
            true,
        );
    }, [instance, spec, height, wide]);

    return (
        <div
            ref={host}
            className="chart-canvas"
            aria-hidden="true"
            style={{ height: chartHeights[height] }}
        />
    );
};

/**
 * Draws a chart with ECharts. Load it with `import()`: it is the only code
 * that needs the library. The theme is fixed when ECharts creates a chart, so
 * a theme change starts a new one.
 */
export default function EChart(props: Props) {
    const theme = useSyncExternalStore(subscribeTheme, currentTheme);
    return <Canvas key={theme} {...props} />;
}
