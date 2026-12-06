const DARKEN = 0.6;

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
