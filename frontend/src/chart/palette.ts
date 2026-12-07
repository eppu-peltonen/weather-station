import { type Measure, measures } from "../tokens";
import type { Palette } from "./types";

/** Reads the design tokens as they resolve at `host`, so a section showing the other theme gets its own colours. */
export const readPalette = (host: HTMLElement): Palette => {
    const probe = document.createElement("span");
    host.append(probe);
    const colour = (token: string) => {
        probe.style.color = `var(--${token})`;
        return getComputedStyle(probe).color;
    };
    const style = getComputedStyle(host);
    const token = (name: string) => style.getPropertyValue(`--${name}`).trim();
    const px = (name: string) => Number.parseFloat(token(name));

    const palette: Palette = {
        surface: colour("surface"),
        surfaceContainer: colour("surface-container"),
        onSurface: colour("on-surface"),
        onSurfaceVariant: colour("on-surface-variant"),
        outlineVariant: colour("outline-variant"),
        measures: Object.fromEntries(
            measures.map((m) => [m, colour(`measure-${m}`)]),
        ) as Record<Measure, string>,
        heat: {
            cold: colour("heat-cold"),
            neutral: colour("heat-neutral"),
            hot: colour("heat-hot"),
        },
        fontSans: token("font-sans"),
        bodySmall: px("body-small-size"),
        bodyMedium: px("body-medium-size"),
        shapeMedium: px("shape-medium"),
        elevation: token("elevation-2"),
        labelWidth: px("breakpoint-sm"),
    };
    probe.remove();
    return palette;
};
