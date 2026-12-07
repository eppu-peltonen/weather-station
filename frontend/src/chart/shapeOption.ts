import { decimalsOf, formatNumber, formatValue } from "../format";
import { mix } from "./colour";
import { isSparkline, type Layout } from "./layout";
import type { HeatSpec, Palette, RoseSpec } from "./types";

const LEGEND_BAR = { width: 16, height: 120 };
/** Leaves room for the title above and a two-row legend below. */
const ROSE_RADIUS = ["8%", "64%"];
/** How much of the measure colour the faintest class of a rose has. */
const ROSE_FAINTEST = 0.25;

const scaleColours = (spec: HeatSpec, p: Palette) =>
    spec.scale === "temperature"
        ? [p.heat.cold, p.heat.neutral, p.heat.hot]
        : [p.surface, p.measures[spec.scale]];

const HATCH_ANGLE = Math.PI / 4;

/** Diagonal stripes over a cell, for values that rest on incomplete data. */
const hatch = (p: Palette) => ({
    symbol: "rect",
    dashArrayX: [1, 0],
    dashArrayY: [2, 3],
    rotation: HATCH_ANGLE,
    color: p.onSurface,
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

/** A halo of surface keeps the text readable on every colour of the scale. */
const valueLabel = (spec: HeatSpec, p: Palette) => ({
    show: true,
    color: p.onSurface,
    textBorderColor: p.surface,
    textBorderWidth: 2,
    formatter: (item: { value: [number, number, number] }) =>
        formatNumber(item.value[2], decimalsOf(spec.unit)),
});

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
                ...(spec.showValues ? { label: valueLabel(spec, p) } : {}),
            },
        ],
    };
};

/** The length of each petal: its classes added up. Empty when the rose has no classes. */
export const petalTotals = (spec: RoseSpec): number[] =>
    spec.classes.length === 0
        ? []
        : spec.directions.map((_, d) =>
              spec.classes.reduce((sum, c) => sum + c.values[d], 0),
          );

const petalText = (spec: RoseSpec, direction: number) =>
    [
        `${spec.directions[direction]}: <b>${formatValue(petalTotals(spec)[direction], spec.unit)}</b>`,
        ...spec.classes.map(
            (c) => `${c.name}: ${formatValue(c.values[direction], spec.unit)}`,
        ),
    ].join("<br/>");

/** One hue, from faint to full along the classes. */
const classColour = (spec: RoseSpec, p: Palette, index: number) => {
    const step = index / Math.max(spec.classes.length - 1, 1);
    return mix(
        p.surface,
        p.measures[spec.measure],
        ROSE_FAINTEST + (1 - ROSE_FAINTEST) * step,
    );
};

export const roseOption = (spec: RoseSpec, p: Palette) => ({
    polar: { radius: ROSE_RADIUS },
    angleAxis: {
        type: "category",
        data: spec.directions,
        startAngle: 90,
        clockwise: true,
    },
    radiusAxis: {
        axisLabel: {
            formatter: (v: number) =>
                formatNumber(v, Number.isInteger(v) ? 0 : 1),
        },
    },
    tooltip: {
        trigger: "axis",
        confine: true,
        formatter: ([item]: { dataIndex: number }[]) =>
            petalText(spec, item.dataIndex),
    },
    series: spec.classes.map((c, i) => ({
        type: "bar",
        coordinateSystem: "polar",
        stack: "classes",
        name: c.name,
        color: classColour(spec, p, i),
        data: c.values,
    })),
});
