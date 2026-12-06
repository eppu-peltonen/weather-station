import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { colourDifference, visions } from "./colourVision";
import { contrastRatio } from "./contrast";
import {
    colourTokens,
    heatTokens,
    measures,
    shapeTokens,
    spacingTokens,
    textTokens,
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

const textOn: [string, string][] = [
    ["ink", "paper"],
    ["ink", "raised"],
    ["ink", "sunken"],
    ["muted", "paper"],
    ["muted", "raised"],
    ["muted", "sunken"],
    ["good-text", "paper"],
    ["good-text", "raised"],
    ["good-text", "good-fill"],
    ["warning-text", "paper"],
    ["warning-text", "raised"],
    ["warning-text", "warning-fill"],
    ["danger-text", "paper"],
    ["danger-text", "raised"],
    ["danger-text", "danger-fill"],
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
            ...colourTokens,
            ...spacingTokens,
            ...textTokens,
            ...shapeTokens,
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

    for (const [side, theme] of sides) {
        const colours = measures.map((m) => colour(`measure-${m}`, side));

        it.each(
            measures,
        )(`${theme}: %s is visible on paper and raised`, (m) => {
            for (const bg of ["paper", "raised"]) {
                expect(
                    contrastRatio(
                        colour(`measure-${m}`, side),
                        colour(bg, side),
                    ),
                ).toBeGreaterThanOrEqual(3);
            }
        });

        it(`${theme}: the heat scale ends are visible on paper`, () => {
            for (const end of ["heat-cold", "heat-hot"]) {
                expect(
                    contrastRatio(colour(end, side), colour("paper", side)),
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
