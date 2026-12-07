import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { colourDifference, visions } from "./colourVision";
import { contrastRatio } from "./contrast";
import {
    colourRoles,
    elevationTokens,
    heatTokens,
    measures,
    shapeTokens,
    spacingTokens,
    statuses,
    typeTokens,
} from "./tokens";

type Side = 0 | 1;

const MIN_DIFFERENCE = 15;

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

const colour = (name: string, side: Side) => {
    const match = css.match(
        new RegExp(`--${name}:\\s*light-dark\\((#\\w{6}),\\s*(#\\w{6})\\)`),
    );
    if (!match) throw Error(`--${name} is not a light-dark() colour`);
    return match[side + 1];
};

const surfaces = colourRoles
    .map((c) => c.role)
    .filter((role) => role.startsWith("surface"));

// Text drawn straight on a surface: muted text, links and tabs, and status words.
const textRoles = [
    "on-surface-variant",
    "primary",
    ...Object.values(statuses).map((s) => s.text),
];

const textOn: [string, string][] = [
    ...colourRoles.flatMap(({ role, on }): [string, string][] =>
        on ? [[on, role]] : [],
    ),
    ...textRoles.flatMap((text) =>
        surfaces.map((surface): [string, string] => [text, surface]),
    ),
];

describe("tokens.css", () => {
    for (const [side, theme] of [
        [0, "light"],
        [1, "dark"],
    ] as const) {
        it.each(textOn)(`${theme}: %s on %s reaches 4.5:1`, (fg, bg) => {
            expect(
                contrastRatio(colour(fg, side), colour(bg, side)),
            ).toBeGreaterThanOrEqual(4.5);
        });
    }

    it("defines every token the styleguide shows", () => {
        const names = [
            ...colourRoles.flatMap(({ role, on }) =>
                on ? [role, on] : [role],
            ),
            ...Object.values(statuses).flatMap((s) => [s.text, s.container]),
            ...spacingTokens,
            ...typeTokens,
            ...shapeTokens,
            ...elevationTokens,
            ...heatTokens,
            ...measures.map((m) => `measure-${m}`),
        ];
        for (const name of names) {
            expect(css).toContain(`--${name}:`);
        }
    });
});

describe("chart colours", () => {
    const sides = [
        [0, "light"],
        [1, "dark"],
    ] as const;

    // Charts sit on the page surface, and on cards and tiles.
    const chartSurfaces = ["surface", "surface-container-low"];

    for (const [side, theme] of sides) {
        const colours = measures.map((m) => colour(`measure-${m}`, side));

        it.each(
            measures,
        )(`${theme}: %s is visible on the surfaces charts sit on`, (m) => {
            for (const bg of chartSurfaces) {
                expect(
                    contrastRatio(
                        colour(`measure-${m}`, side),
                        colour(bg, side),
                    ),
                ).toBeGreaterThanOrEqual(3);
            }
        });

        it(`${theme}: the heat scale ends are visible on the surface`, () => {
            for (const end of ["heat-cold", "heat-hot"]) {
                expect(
                    contrastRatio(colour(end, side), colour("surface", side)),
                ).toBeGreaterThanOrEqual(3);
            }
        });

        it.each(visions)(`${theme}: measures stay apart for %s`, (vision) => {
            for (const [i, a] of colours.entries()) {
                for (const b of colours.slice(i + 1)) {
                    expect(colourDifference(a, b, vision)).toBeGreaterThan(
                        MIN_DIFFERENCE,
                    );
                }
            }
        });
    }
});
