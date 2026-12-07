import {
    decimalsOf,
    formatDate,
    formatDayMonth,
    formatNumber,
    formatTime,
} from "../format";
import { colourOf } from "./colour";
import type { ChartSpec, Palette, Point, Series } from "./types";

type Row = { name: string; colour: string; at: Map<number, number | null> };

const row = (name: string, colour: string, points: readonly Point[]): Row => ({
    name,
    colour,
    at: new Map(points),
});

const rows = (spec: ChartSpec, p: Palette): Row[] => {
    if (spec.kind === "line" || spec.kind === "bar") {
        return spec.series.map((s: Series) =>
            row(s.name, colourOf(s.measure, p), s.points),
        );
    }
    if (spec.kind !== "band") return [];
    const colour = p.measures[spec.measure];
    // A band standing on its mean line has no separate low row.
    const low =
        spec.low === spec.mean ? [] : [row(spec.names.low, colour, spec.low)];
    return [
        row(spec.names.high, colour, spec.high),
        row(spec.names.mean, colour, spec.mean),
        ...low,
        ...(spec.overlay
            ? [
                  row(
                      spec.overlay.name,
                      colourOf(spec.overlay.measure, p),
                      spec.overlay.points,
                  ),
              ]
            : []),
    ];
};

const dot = (colour: string) =>
    `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${colour}"></span>`;

/** How a time on a chart's time axis is written. */
export const momentText = (spec: ChartSpec, time: number): string => {
    const when = new Date(time);
    return "dayOfYear" in spec && spec.dayOfYear
        ? formatDayMonth(when)
        : `${formatDate(when)} ${formatTime(when)}`;
};

/** Tooltip text for a time chart: the time, then every series at that time. */
export const timeTooltip = (spec: ChartSpec, p: Palette) => {
    const all = rows(spec, p);
    return (params: unknown): string => {
        const first = Array.isArray(params) ? params[0] : params;
        const time = Number(first?.axisValue);
        const lines = all.map(
            (r) =>
                `${dot(r.colour)}${r.name}: <b>${formatNumber(r.at.get(time), decimalsOf(spec.unit))}</b>`,
        );
        return [momentText(spec, time), ...lines].join("<br/>");
    };
};
