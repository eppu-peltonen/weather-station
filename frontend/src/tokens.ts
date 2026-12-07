// Token names for the styleguide. Values live in tokens.css and nowhere else.

// M3 colour roles, each a colour with the role drawn on it (`on-…`), or none for surfaces
// and lines that only carry other roles.
export const colourRoles = [
    { role: "primary", on: "on-primary" },
    { role: "primary-container", on: "on-primary-container" },
    { role: "secondary", on: "on-secondary" },
    { role: "secondary-container", on: "on-secondary-container" },
    { role: "surface", on: "on-surface" },
    { role: "surface-container-lowest", on: "on-surface" },
    { role: "surface-container-low", on: "on-surface" },
    { role: "surface-container", on: "on-surface" },
    { role: "surface-container-high", on: "on-surface" },
    { role: "surface-container-highest", on: "on-surface" },
    { role: "outline", on: null },
    { role: "outline-variant", on: null },
    { role: "error", on: "on-error" },
    { role: "error-container", on: "on-error-container" },
    { role: "good-container", on: "on-good-container" },
    { role: "warning-container", on: "on-warning-container" },
] as const;

// Status roles: danger is M3's error, good and warning follow its pattern.
export const statuses = {
    good: { text: "good", container: "good-container" },
    warning: { text: "warning", container: "warning-container" },
    danger: { text: "error", container: "error-container" },
} as const;

export const spacingTokens = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `space-${n}`);

export const typeRoles = [
    "display",
    "headline",
    "title",
    "body",
    "label",
].flatMap((role) =>
    ["large", "medium", "small"].map((size) => `${role}-${size}`),
);

export const typeTokens = typeRoles.flatMap((role) =>
    ["size", "line-height", "weight"].map((part) => `${role}-${part}`),
);

export const shapeTokens = [
    "shape-none",
    "shape-extra-small",
    "shape-small",
    "shape-medium",
    "shape-large",
    "shape-extra-large",
    "shape-full",
] as const;

export const elevationLevels = [0, 1, 2, 3] as const;

export const elevationTokens = elevationLevels.flatMap((n) => [
    `elevation-${n}`,
    `elevation-${n}-surface`,
]);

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
