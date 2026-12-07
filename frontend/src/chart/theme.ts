import type { Palette } from "./types";

const noLine = { show: false };

const valueAxis = (p: Palette) => ({
    axisLine: noLine,
    axisTick: noLine,
    axisLabel: { color: p.onSurfaceVariant },
    splitLine: {
        show: true,
        lineStyle: { color: p.outlineVariant, type: "dashed", width: 1 },
    },
});

const flatAxis = (p: Palette) => ({
    axisLine: noLine,
    axisTick: noLine,
    axisLabel: { color: p.onSurfaceVariant },
    splitLine: noLine,
});

/**
 * The ECharts theme: every colour and font a chart uses comes from here,
 * built from the design tokens read into the palette.
 */
export const buildTheme = (p: Palette) => ({
    color: Object.values(p.measures),
    backgroundColor: "transparent",
    textStyle: {
        color: p.onSurface,
        fontFamily: p.fontSans,
        fontSize: p.bodySmall,
    },
    title: {
        textStyle: {
            color: p.onSurface,
            fontFamily: p.fontSans,
            fontSize: p.bodyMedium,
            fontWeight: "normal",
        },
    },
    legend: {
        textStyle: { color: p.onSurface, fontSize: p.bodySmall },
        inactiveColor: p.onSurfaceVariant,
    },
    tooltip: {
        backgroundColor: p.surfaceContainer,
        borderWidth: 0,
        borderRadius: p.shapeMedium,
        extraCssText: `box-shadow: ${p.elevation};`,
        textStyle: {
            color: p.onSurface,
            fontFamily: p.fontSans,
            fontSize: p.bodyMedium,
        },
        axisPointer: {
            lineStyle: { color: p.onSurfaceVariant, type: "dashed", width: 1 },
            crossStyle: { color: p.onSurfaceVariant, type: "dashed", width: 1 },
        },
    },
    valueAxis: valueAxis(p),
    categoryAxis: flatAxis(p),
    timeAxis: flatAxis(p),
    radiusAxis: valueAxis(p),
    angleAxis: flatAxis(p),
    markLine: {
        symbol: "none",
        label: noLine,
        lineStyle: { color: p.onSurface, type: "solid", width: 1 },
    },
    heatmap: { itemStyle: { borderColor: p.surface, borderWidth: 1 } },
    visualMap: {
        textStyle: { color: p.onSurfaceVariant, fontSize: p.bodySmall },
    },
});
