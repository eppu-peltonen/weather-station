import type { Unit } from "../format";
import type { Measure } from "../tokens";

export type ChartHeight = "sparkline" | "standard" | "tall";

/** Pixel heights of the three chart sizes. */
export const chartHeights: Record<ChartHeight, number> = {
    sparkline: 40,
    standard: 240,
    tall: 360,
};

/** A time in epoch milliseconds and its value; null is a missing observation. */
export type Point = readonly [time: number, value: number | null];

export type Series = {
    name: string;
    /** "coverage" counts received data, not weather, and is drawn in the neutral on-surface-variant colour. */
    measure: Measure | "coverage";
    points: readonly Point[];
    /** A thinner line, for a measure drawn beside its main series. */
    thin?: boolean;
    /** Line style; a second series of one measure differs by it as well as by width. */
    dash?: "dashed" | "dotted";
    /** Drawn as this instead of the chart's kind, e.g. a running total over bars. */
    draw?: "line" | "bar";
    /** The measure's colour, darkened. */
    darker?: boolean;
    /** An index with no unit, such as UV; its values are shown as bare numbers. */
    unitless?: boolean;
    /** Read against a second value axis on the right. */
    rightAxis?: boolean;
};

/** One to three series: more than that is not readable. */
export type SeriesList =
    | readonly [Series]
    | readonly [Series, Series]
    | readonly [Series, Series, Series];

type Common = {
    title: string;
    unit: Unit;
};

/** A stretch of time, from and to in epoch milliseconds. */
export type Span = [from: number, to: number];

/** Named stretches shaded behind the first series, in its measure's colour. */
export type Shade = { name: string; spans: readonly Span[] };

export type LineSpec = Common & {
    kind: "line" | "bar";
    series: SeriesList;
    shade?: Shade;
    /** Bucket length in ms; a gap of more than two buckets is not bridged. */
    bucketMs: number;
    /** Draws a solid line at zero, for temperatures. */
    zeroLine?: boolean;
    /** Times stand for days shared by several years: shown as `2.12.`, nothing more. */
    dayOfYear?: boolean;
};

/** A min–max band around a mean line. */
export type BandSpec = Common & {
    kind: "band";
    measure: Measure;
    names: { low: string; high: string; mean: string };
    low: readonly Point[];
    high: readonly Point[];
    mean: readonly Point[];
    /** One more line over the band, in its own measure and line style. */
    overlay?: Series;
    shade?: Shade;
    bucketMs: number;
    zeroLine?: boolean;
};

/** Cells are [column, row, value]; a missing cell is left empty. */
export type HeatSpec = Common & {
    kind: "heat";
    /** "temperature" is blue to red centred on 0; the others run from the surface to that measure's colour. */
    scale: "temperature" | "rain" | "wind";
    columns: readonly string[];
    rows: readonly string[];
    cells: readonly (readonly [number, number, number | null])[];
    /** Cells [column, row] drawn hatched: their value rests on incomplete data. */
    hatched?: readonly (readonly [number, number])[];
    /** The name a cell is shown under, with its value; the default is row and column. */
    cellName?: (column: number, row: number) => string;
    /** Writes each value in its cell, for grids with cells large enough to read. */
    showValues?: boolean;
};

/** Shares stacked by class in each compass direction, the first direction pointing north. */
export type RoseSpec = Common & {
    kind: "rose";
    measure: Measure;
    directions: readonly string[];
    /** Innermost and faintest first, one value per direction; none when there is nothing to draw. */
    classes: readonly { name: string; values: readonly number[] }[];
};

export type ChartSpec = LineSpec | BandSpec | HeatSpec | RoseSpec;

/** Everything the charts take from the design tokens, read once per theme. */
export type Palette = {
    surface: string;
    surfaceContainer: string;
    onSurface: string;
    onSurfaceVariant: string;
    outlineVariant: string;
    measures: Record<Measure, string>;
    heat: { cold: string; neutral: string; hot: string };
    fontSans: string;
    bodySmall: number;
    bodyMedium: number;
    /** Corner radius of the tooltip, in px. */
    shapeMedium: number;
    /** The tooltip's shadow, a CSS box-shadow. */
    elevation: string;
    /** From this container width, lines are labelled directly. */
    labelWidth: number;
};
