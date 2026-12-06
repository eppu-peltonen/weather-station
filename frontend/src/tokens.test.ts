import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { colourTokens, shapeTokens, spacingTokens, textTokens } from "./tokens";

type Side = 0 | 1;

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
        ];
        for (const name of names) {
            expect(css).toContain(`--${name}:`);
        }
    });
});
