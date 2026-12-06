// Token names for the styleguide. Values live in tokens.css and nowhere else.
export const colourTokens = [
    "paper",
    "raised",
    "sunken",
    "ink",
    "muted",
    "line",
    "hairline",
    "good-text",
    "good-fill",
    "warning-text",
    "warning-fill",
    "danger-text",
    "danger-fill",
] as const;

export const spacingTokens = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `space-${n}`);

export const textTokens = [12, 14, 16, 20, 24, 32, 48].map((n) => `text-${n}`);

export const shapeTokens = ["radius-a", "radius-b", "radius-c"] as const;

// What the charts draw, one colour token (`measure-<name>`) each.
export const measures = [
    "outdoor-temp",
    "indoor-temp",
    "rain",
    "humidity",
    "pressure",
    "wind",
    "sun",
] as const;
export type Measure = (typeof measures)[number];

export const heatTokens = ["heat-cold", "heat-neutral", "heat-hot"] as const;
