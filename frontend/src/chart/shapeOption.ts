import { formatNumber } from "../format";
import { isSparkline, type Layout } from "./layout";
import type { HeatSpec, Palette, RoseSpec } from "./types";

const LEGEND_BAR = { width: 16, height: 120 };
const ROSE_RADIUS = ["12%", "72%"];

const scaleColours = (spec: HeatSpec, p: Palette) =>
    spec.scale === "temperature"
        ? [p.heat.cold, p.heat.neutral, p.heat.hot]
        : [p.paper, p.measures.rain];

/** Temperatures are centred on 0 °C; rain starts at 0. */
const scaleDomain = (spec: HeatSpec): [number, number] => {
    const xs = spec.cells.flatMap(([, , v]) => (v === null ? [] : [v]));
    const top = Math.max(...xs.map(Math.abs), 0);
    return spec.scale === "temperature" ? [-top, top] : [0, top];
};

export const heatOption = (spec: HeatSpec, p: Palette, l: Layout) => {
    const [min, max] = scaleDomain(spec);
    return {
        xAxis: { type: "category", data: spec.columns, show: !isSparkline(l) },
        yAxis: {
            type: "category",
            data: spec.rows,
            inverse: true,
            show: !isSparkline(l),
        },
        visualMap: {
            type: "continuous",
            min,
            max,
            dimension: 2,
            show: !isSparkline(l),
            orient: "horizontal",
            left: "center",
            bottom: 0,
            itemWidth: LEGEND_BAR.width,
            itemHeight: LEGEND_BAR.height,
            inRange: { color: scaleColours(spec, p) },
            formatter: (v: number) => formatNumber(v),
        },
        tooltip: {
            trigger: "item",
            confine: true,
            formatter: (item: { value: [number, number, number | null] }) =>
                `${spec.rows[item.value[1]]} ${spec.columns[item.value[0]]}: <b>${formatNumber(item.value[2])}</b>`,
        },
        series: [
            {
                type: "heatmap",
                data: spec.cells.filter(([, , v]) => v !== null),
            },
        ],
    };
};

export const roseOption = (spec: RoseSpec, p: Palette) => ({
    polar: { radius: ROSE_RADIUS },
    angleAxis: {
        type: "category",
        data: spec.directions,
        startAngle: 90,
        clockwise: true,
    },
    radiusAxis: {},
    tooltip: {
        trigger: "item",
        confine: true,
        valueFormatter: (v: unknown) => formatNumber(Number(v)),
    },
    series: [
        {
            type: "bar",
            coordinateSystem: "polar",
            color: p.measures[spec.measure],
            data: spec.values,
        },
    ],
});
