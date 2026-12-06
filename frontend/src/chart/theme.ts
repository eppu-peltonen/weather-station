import type { Palette } from "./types";

const noLine = { show: false };

const valueAxis = (p: Palette) => ({
    axisLine: noLine,
    axisTick: noLine,
    axisLabel: { color: p.muted },
    splitLine: {
        show: true,
        lineStyle: { color: p.hairline, type: "dashed", width: 1 },
    },
});

const flatAxis = (p: Palette) => ({
    axisLine: noLine,
    axisTick: noLine,
    axisLabel: { color: p.muted },
    splitLine: noLine,
});

/**
 * The ECharts theme: every colour and font a chart uses comes from here,
 * built from the design tokens read into the palette.
 */
export const buildTheme = (p: Palette) => ({
    color: Object.values(p.measures),
    backgroundColor: "transparent",
    textStyle: { color: p.ink, fontFamily: p.fontSans, fontSize: p.text12 },
    title: {
        textStyle: {
            color: p.ink,
            fontFamily: p.fontSans,
            fontSize: p.text14,
            fontWeight: "normal",
        },
    },
    legend: {
        textStyle: { color: p.ink, fontSize: p.text12 },
        inactiveColor: p.muted,
    },
    tooltip: {
        backgroundColor: p.raised,
        borderColor: p.hairline,
        textStyle: { color: p.ink, fontSize: p.text14 },
        axisPointer: {
            lineStyle: { color: p.muted, type: "dashed", width: 1 },
            crossStyle: { color: p.muted, type: "dashed", width: 1 },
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
        lineStyle: { color: p.ink, type: "solid", width: 1 },
    },
    heatmap: { itemStyle: { borderColor: p.paper, borderWidth: 1 } },
    visualMap: { textStyle: { color: p.muted, fontSize: p.text12 } },
});
