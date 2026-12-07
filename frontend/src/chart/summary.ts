import { formatDate, formatNumber, formatTime, formatValue } from "../format";
import { strings } from "../strings";
import { petalTotals } from "./shapeOption";
import type { ChartSpec, Point } from "./types";

type Stats = { min: number; max: number; mean: number };
type Entry = { name?: string; stats: Stats; unitless?: boolean };

const values = (points: readonly Point[]): number[] =>
    points.flatMap(([, v]) => (v === null ? [] : [v]));

const mean = (xs: readonly number[]) =>
    xs.reduce((sum, x) => sum + x, 0) / xs.length;

const statsOf = (xs: readonly number[]): Stats | null =>
    xs.length === 0
        ? null
        : { min: Math.min(...xs), max: Math.max(...xs), mean: mean(xs) };

const entries = (spec: ChartSpec): Entry[] => {
    const found: (Entry | null)[] = [];
    if (spec.kind === "line" || spec.kind === "bar") {
        for (const s of spec.series) {
            const stats = statsOf(values(s.points));
            found.push(stats && { name: s.name, stats, unitless: s.unitless });
        }
    } else if (spec.kind === "band") {
        const low = statsOf(values(spec.low));
        const high = statsOf(values(spec.high));
        const middle = statsOf(values(spec.mean));
        found.push(
            low &&
                high &&
                middle && {
                    stats: { min: low.min, max: high.max, mean: middle.mean },
                },
        );
        const overlay = spec.overlay && statsOf(values(spec.overlay.points));
        if (spec.overlay && overlay) {
            found.push({ name: spec.overlay.name, stats: overlay });
        }
    } else if (spec.kind === "heat") {
        const stats = statsOf(
            spec.cells.flatMap(([, , v]) => (v === null ? [] : [v])),
        );
        found.push(stats && { stats });
    } else if (spec.kind === "rose") {
        const stats = statsOf(petalTotals(spec));
        found.push(stats && { stats });
    }
    return found.filter((e): e is Entry => e !== null);
};

/** Whether there is anything to draw. */
export const hasData = (spec: ChartSpec): boolean => entries(spec).length > 0;

const rangeOf = (spec: ChartSpec): string | null => {
    if (spec.kind === "rose") return null;
    if (spec.kind === "heat") {
        const [first, last] = [spec.columns[0], spec.columns.at(-1)];
        return first === undefined ? null : `${first}–${last}`;
    }
    const times = (
        spec.kind === "band" ? spec.mean : spec.series.flatMap((s) => s.points)
    ).map(([t]) => t);
    if (times.length === 0) return null;
    const [from, to] = [Math.min(...times), Math.max(...times)];
    const text = (t: number) =>
        `${formatDate(new Date(t))} ${formatTime(new Date(t))}`;
    return `${text(from)}–${text(to)}`;
};

const describeEntry = (
    spec: ChartSpec,
    { name, stats, unitless }: Entry,
): string => {
    const at = (v: number) =>
        unitless ? formatNumber(v, 1) : formatValue(v, spec.unit);
    const c = strings.chart;
    const parts = `${c.min} ${at(stats.min)}, ${c.max} ${at(stats.max)}, ${c.mean} ${at(stats.mean)}.`;
    return name ? `${name}: ${parts}` : parts;
};

/** The chart in words for screen readers: range, min, max and mean. */
export const summarize = (spec: ChartSpec): string => {
    const range = rangeOf(spec);
    return [
        `${spec.title} (${spec.unit}).`,
        range && `${strings.chart.range}: ${range}.`,
        ...entries(spec).map((e) => describeEntry(spec, e)),
    ]
        .filter(Boolean)
        .join(" ");
};
