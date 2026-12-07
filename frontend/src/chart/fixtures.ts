// Made-up observations for the styleguide: no network, the same every time.
import { strings } from "../strings";
import type {
    BandSpec,
    ChartSpec,
    HeatSpec,
    LineSpec,
    Point,
    RoseSpec,
} from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const START = Date.UTC(2026, 0, 5);
const s = strings.styleguide;

const sample = (
    count: number,
    step: number,
    value: (i: number) => number | null,
): Point[] =>
    Array.from(
        { length: count },
        (_, i): Point => [START + i * step, value(i)],
    );

const daily = (i: number) => Math.sin(((i - 9) / 24) * 2 * Math.PI);
const round = (x: number) => Math.round(x * 10) / 10;

/** Two days of hourly temperatures, with a missing stretch in the indoor series. */
const temperatures: LineSpec = {
    kind: "line",
    title: s.temperature,
    unit: "°C",
    bucketMs: HOUR,
    zeroLine: true,
    series: [
        {
            name: s.outdoorTemp,
            measure: "outdoor-temp",
            points: sample(48, HOUR, (i) => round(-2 + 5 * daily(i) - i / 16)),
        },
        {
            name: s.indoorTemp,
            measure: "indoor-temp",
            points: sample(48, HOUR, (i) =>
                i >= 20 && i < 26 ? null : round(21 + daily(i)),
            ),
        },
    ],
};

const band: BandSpec = {
    kind: "band",
    title: s.temperature,
    unit: "°C",
    measure: "outdoor-temp",
    names: { low: s.min, high: s.max, mean: s.mean },
    bucketMs: DAY,
    zeroLine: true,
    low: sample(14, DAY, (i) => round(-8 + 4 * Math.sin(i / 2))),
    high: sample(14, DAY, (i) => round(-2 + 4 * Math.sin(i / 2))),
    mean: sample(14, DAY, (i) => round(-5 + 4 * Math.sin(i / 2))),
};

const rain: LineSpec = {
    kind: "bar",
    title: s.rainfall,
    unit: "mm/h",
    bucketMs: HOUR,
    series: [
        {
            name: s.rainfall,
            measure: "rain",
            points: sample(24, HOUR, (i) =>
                round(Math.max(0, 2.5 * Math.sin(i / 3) - 0.8)),
            ),
        },
    ],
};

const heat: HeatSpec = {
    kind: "heat",
    title: s.temperature,
    unit: "°C",
    scale: "temperature",
    columns: Array.from({ length: 24 }, (_, h) => String(h)),
    rows: s.weekdays,
    cells: s.weekdays.flatMap((_, day) =>
        Array.from({ length: 24 }, (_, hour) => {
            const swing = -6 * Math.cos(((hour - 3) / 24) * 2 * Math.PI);
            return [hour, day, round(-4 + 3 * day + swing)] as const;
        }),
    ),
};

const directions = Object.values(strings.compass);
const { speedClass } = strings.history.windRose;

const rose: RoseSpec = {
    kind: "rose",
    title: s.rose,
    unit: "%",
    measure: "wind",
    directions,
    classes: [
        speedClass("0,5", "4"),
        speedClass("4", "8"),
        speedClass("8", null),
    ].map((name, c) => ({
        name,
        values: directions.map((_, i) =>
            round((4 - c) * Math.cos(((i - 10) / 16) * Math.PI) ** 2),
        ),
    })),
};

export const fixtures: Record<
    "line" | "band" | "bar" | "heat" | "rose",
    ChartSpec
> = { line: temperatures, band, bar: rain, heat, rose };
