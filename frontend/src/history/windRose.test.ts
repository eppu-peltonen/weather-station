import { describe, expect, it } from "vitest";
import { buildOption } from "../chart/option";
import { hasData } from "../chart/summary";
import { palette } from "../chart/testPalette";
import {
    calmText,
    EMPTY_WINDROSE,
    type WindroseDto,
    windRoseSpec,
    windrosePath,
} from "./windRose";

// Eight records: two calm, three from the north and three from the south-west.
const dto: WindroseDto = {
    directions: ["N", "SW"],
    speed_classes: [
        { from: 0.5, to: 2 },
        { from: 2, to: null },
    ],
    shares: [
        [25, 12.5],
        [0, 37.5],
    ],
    calm_share: 25,
    total: 8,
};

const option = (response: WindroseDto) =>
    buildOption(windRoseSpec(response), palette, {
        height: "tall",
        wide: false,
    });

describe("wind rose", () => {
    it("stacks one series per speed class in each direction", () => {
        const { series, angleAxis, legend } = JSON.parse(
            JSON.stringify(option(dto)),
        );
        expect(angleAxis.data).toEqual(["P", "LO"]);
        expect(legend.show).toBe(true);
        expect(series.map((s: { name: string }) => s.name)).toEqual([
            "0,5–2 m/s",
            "vähintään 2 m/s",
        ]);
        expect(series.map((s: { data: number[] }) => s.data)).toEqual([
            [25, 0],
            [12.5, 37.5],
        ]);
        expect(
            new Set(series.map((s: { stack: string }) => s.stack)).size,
        ).toBe(1);
        expect(series[0].color).not.toBe(series[1].color);
    });

    it("draws the API's three speed classes as three stacked series", () => {
        const response: WindroseDto = {
            directions: ["N", "SW"],
            speed_classes: [
                { from: 0.5, to: 4 },
                { from: 4, to: 8 },
                { from: 8, to: null },
            ],
            shares: [
                [25, 0, 12.5],
                [0, 25, 12.5],
            ],
            calm_share: 25,
            total: 8,
        };
        const { series } = JSON.parse(JSON.stringify(option(response)));
        expect(series.map((s: { name: string }) => s.name)).toEqual([
            "0,5–4 m/s",
            "4–8 m/s",
            "vähintään 8 m/s",
        ]);
        expect(series.map((s: { data: number[] }) => s.data)).toEqual([
            [25, 0],
            [0, 25],
            [12.5, 12.5],
        ]);
        expect(
            new Set(series.map((s: { stack: string }) => s.stack)).size,
        ).toBe(1);
        expect(
            new Set(series.map((s: { color: string }) => s.color)).size,
        ).toBe(3);
    });

    it("has petals that with the calm share make 100 %", () => {
        const petals = windRoseSpec(dto).classes.flatMap((c) => c.values);
        const total = petals.reduce((sum, v) => sum + v, dto.calm_share);
        expect(total).toBeCloseTo(100);
    });

    it("states the calm share and its limit", () => {
        expect(calmText(dto)).toBe(
            "Tyyntä (alle 0,5 m/s) 25,0 % havainnoista.",
        );
    });

    it("draws an all-calm range, but not one without records", () => {
        const calm = {
            ...dto,
            shares: [
                [0, 0],
                [0, 0],
            ],
            calm_share: 100,
        };
        expect(hasData(windRoseSpec(calm))).toBe(true);
        expect(hasData(windRoseSpec(EMPTY_WINDROSE))).toBe(false);
        expect(calmText(EMPTY_WINDROSE)).toBeNull();
    });

    it("asks for the window", () => {
        const window = {
            from: new Date("2026-12-01T00:00:00Z"),
            to: new Date("2026-12-02T00:00:00Z"),
        };
        expect(windrosePath(window)).toBe(
            "/windrose?from=2026-12-01T00:00:00.000Z&to=2026-12-02T00:00:00.000Z",
        );
    });
});
