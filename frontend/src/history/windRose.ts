// The Kuviot tab's wind rose: the response of /api/windrose as a chart and its calm share.
// Takes and returns data; the API is at the edge.
import type { RoseSpec } from "../chart/types";
import { formatNumber, formatValue } from "../format";
import { strings } from "../strings";
import type { Window } from "./range";

/** Shares are percent of `total`, per direction and then speed class; speeds are m/s. */
export type WindroseDto = {
    directions: (keyof typeof strings.compass)[];
    speed_classes: { from: number; to: number | null }[];
    shares: number[][];
    calm_share: number;
    total: number;
};

export const EMPTY_WINDROSE: WindroseDto = {
    directions: [],
    speed_classes: [],
    shares: [],
    calm_share: 0,
    total: 0,
};

export const windrosePath = ({ from, to }: Window) =>
    `/windrose?from=${from.toISOString()}&to=${to.toISOString()}`;

const speed = (ms: number) => formatNumber(ms, Number.isInteger(ms) ? 0 : 1);

export function windRoseSpec(dto: WindroseDto): RoseSpec {
    const s = strings.history.windRose;
    const classes = dto.total === 0 ? [] : dto.speed_classes;
    return {
        kind: "rose",
        title: s.title,
        unit: "%",
        measure: "wind",
        directions: dto.directions.map((code) => strings.compass[code]),
        classes: classes.map(({ from, to }, c) => ({
            name: s.speedClass(speed(from), to === null ? null : speed(to)),
            values: dto.shares.map((petal) => petal[c]),
        })),
    };
}

/** The share of calm records, which no petal holds; null when there are no records. */
export function calmText(dto: WindroseDto): string | null {
    if (dto.total === 0) return null;
    // Calm is everything slower than the first speed class.
    return strings.history.windRose.calm(
        speed(dto.speed_classes[0].from),
        formatValue(dto.calm_share, "%"),
    );
}
