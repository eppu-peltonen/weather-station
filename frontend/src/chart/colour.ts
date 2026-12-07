import type { Palette, Series } from "./types";

const DARKEN = 0.6;

/** The colour a series is drawn in. */
export const colourOf = (measure: Series["measure"], p: Palette): string =>
    measure === "coverage" ? p.onSurfaceVariant : p.measures[measure];

const channels = (colour: string): [number, number, number] | null => {
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim());
    if (hex) {
        const h =
            hex[1].length === 3
                ? [...hex[1]].map((c) => c + c)
                : hex[1].match(/../g);
        const [r, g, b] = (h ?? []).map((c) => Number.parseInt(c, 16));
        return [r, g, b];
    }
    const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(colour);
    return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
};

/** The same hue, darker: for a series drawn beside another of its measure. */
export const darken = (colour: string): string => {
    const rgb = channels(colour);
    if (!rgb) return colour;
    const [r, g, b] = rgb.map((c) => Math.round(c * DARKEN));
    return `rgb(${r}, ${g}, ${b})`;
};

/** `share` of the way from one colour to another: 0 is `from`, 1 is `to`. */
export const mix = (from: string, to: string, share: number): string => {
    const [a, b] = [channels(from), channels(to)];
    if (!a || !b) return to;
    const [r, g, blue] = a.map((c, i) => Math.round(c + (b[i] - c) * share));
    return `rgb(${r}, ${g}, ${blue})`;
};
