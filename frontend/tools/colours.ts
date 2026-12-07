// Prints the Material Design 3 colour roles for src/tokens.css as light-dark() pairs.
// The values are written into tokens.css by hand; run again only to change the seed:
//   node tools/colours.ts
import {
    argbFromHex,
    Blend,
    type DynamicScheme,
    Hct,
    hexFromArgb,
    SchemeTonalSpot,
    TonalPalette,
} from "@material/material-color-utilities";

const SEED = "#3D7FBF";

// Status colours beside M3's own error roles, harmonised to the seed.
const STATUS = { good: "#2E7D32", warning: "#B26A00" } as const;

const ROLES = {
    primary: "primary",
    "on-primary": "onPrimary",
    "primary-container": "primaryContainer",
    "on-primary-container": "onPrimaryContainer",
    secondary: "secondary",
    "on-secondary": "onSecondary",
    "secondary-container": "secondaryContainer",
    "on-secondary-container": "onSecondaryContainer",
    surface: "surface",
    "on-surface": "onSurface",
    "on-surface-variant": "onSurfaceVariant",
    "surface-container-lowest": "surfaceContainerLowest",
    "surface-container-low": "surfaceContainerLow",
    "surface-container": "surfaceContainer",
    "surface-container-high": "surfaceContainerHigh",
    "surface-container-highest": "surfaceContainerHighest",
    outline: "outline",
    "outline-variant": "outlineVariant",
    error: "error",
    "on-error": "onError",
    "error-container": "errorContainer",
    "on-error-container": "onErrorContainer",
} as const satisfies Record<string, keyof DynamicScheme>;

// The tones M3 gives a custom colour's roles: [light, dark].
const STATUS_TONES = {
    "": [40, 80],
    "-container": [90, 30],
    "on-%-container": [10, 90],
} as const;

const pair = (light: number, dark: number) =>
    `light-dark(${hexFromArgb(light)}, ${hexFromArgb(dark)})`;

const seed = Hct.fromInt(argbFromHex(SEED));
const [light, dark] = [false, true].map(
    (isDark) => new SchemeTonalSpot(seed, isDark, 0),
);

const lines = Object.entries(ROLES).map(
    ([name, role]) => `--${name}: ${pair(light[role], dark[role])};`,
);

for (const [name, hex] of Object.entries(STATUS)) {
    const palette = TonalPalette.fromInt(
        Blend.harmonize(argbFromHex(hex), seed.toInt()),
    );
    for (const [suffix, [l, d]] of Object.entries(STATUS_TONES)) {
        const token = suffix.includes("%")
            ? suffix.replace("%", name)
            : `${name}${suffix}`;
        lines.push(`--${token}: ${pair(palette.tone(l), palette.tone(d))};`);
    }
}

console.log(lines.join("\n"));
