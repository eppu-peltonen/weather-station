import { formatNumber, formatValue } from "../format";
import { isSparkline, type Layout } from "./layout";
import type { HeatSpec, Palette, RoseSpec } from "./types";

const LEGEND_BAR = { width: 16, height: 120 };
const ROSE_RADIUS = ["12%", "72%"];

const scaleColours = (spec: HeatSpec, p: Palette) =>
    spec.scale === "temperature"
        ? [p.heat.cold, p.heat.neutral, p.heat.hot]
        : [p.paper, p.measures[spec.scale]];

const HATCH_ANGLE = Math.PI / 4;

/** Diagonal stripes over a cell, for values that rest on incomplete data. */
const hatch = (p: Palette) => ({
    symbol: "rect",
    dashArrayX: [1, 0],
    dashArrayY: [2, 3],
    rotation: HATCH_ANGLE,
    color: p.ink,
});

const heatData = (spec: HeatSpec, p: Palette) => {
    const hatched = new Set((spec.hatched ?? []).map(([c, r]) => `${c},${r}`));
    return spec.cells
        .filter(([, , v]) => v !== null)
        .map((cell) =>
            hatched.has(`${cell[0]},${cell[1]}`)
                ? { value: cell, itemStyle: { decal: hatch(p) } }
                : { value: cell },
        );
};

const cellText = (
    spec: HeatSpec,
    [column, row, value]: readonly [number, number, number | null],
) =>
    spec.cellName
        ? `${spec.cellName(column, row)}: <b>${formatValue(value, spec.unit)}</b>`
        : `${spec.rows[row]} ${spec.columns[column]}: <b>${formatNumber(value)}</b>`;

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
                cellText(spec, item.value),
        },
        series: [
            {
                type: "heatmap",
                data: heatData(spec, p),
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
