// How two #rrggbb colours differ for people with red or green colour blindness.
// Simulation: Machado et al. 2009 at full severity, in linear RGB; the
// difference is CIE76 delta E in Lab.
type Rgb = [number, number, number];
const matrices = {
    protanopia: [
        [0.152286, 1.052583, -0.204868],
        [0.114503, 0.786281, 0.099216],
        [-0.003882, -0.048116, 1.051998],
    ],
    deuteranopia: [
        [0.367322, 0.860646, -0.227968],
        [0.280085, 0.672501, 0.047413],
        [-0.01182, 0.04294, 0.968881],
    ],
} as const;
export type Vision = keyof typeof matrices;
export const visions = Object.keys(matrices) as Vision[];

const linear = (hex: string): Rgb =>
    [1, 3, 5].map((at) => {
        const c = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as Rgb;

const toLab = ([r, g, b]: Rgb): Rgb => {
    const xyz = [
        (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
        0.2126 * r + 0.7152 * g + 0.0722 * b,
        (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
    ].map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116));
    return [
        116 * xyz[1] - 16,
        500 * (xyz[0] - xyz[1]),
        200 * (xyz[1] - xyz[2]),
    ];
};

const simulate = (hex: string, vision: Vision): Rgb => {
    const rgb = linear(hex);
    return matrices[vision].map((row) =>
        Math.min(
            1,
            Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]),
        ),
    ) as Rgb;
};

export const colourDifference = (a: string, b: string, vision: Vision) => {
    const [l1, a1, b1] = toLab(simulate(a, vision));
    const [l2, a2, b2] = toLab(simulate(b, vision));
    return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
};
