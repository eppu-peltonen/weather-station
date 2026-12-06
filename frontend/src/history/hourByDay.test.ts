import { describe, expect, it } from "vitest";
import { hourByDaySpec, hourWindow } from "./hourByDay";
import type { HistorySeriesDto } from "./series";

const HOUR = 3_600_000;

/** Hourly buckets from an instant, one per hour, valued by their position. */
const hours = (startIso: string, count: number, value = (i: number) => i) => {
    const start = Date.parse(startIso);
    return {
        bucket: "hour",
        t: Array.from({ length: count }, (_, i) => start + i * HOUR),
        fields: {
            temp_c: {
                mean: Array.from({ length: count }, (_, i) => value(i)),
            },
        },
    } as HistorySeriesDto;
};

const cell = (
    spec: ReturnType<typeof hourByDaySpec>,
    col: number,
    row: number,
) => spec.cells.find(([c, r]) => c === col && r === row)?.[2];

describe("hourByDaySpec", () => {
    it("puts a winter hour in its local row", () => {
        // 2026-12-02 12:00 UTC is 14.00 in Helsinki.
        const spec = hourByDaySpec(
            hours("2026-12-02T12:00:00Z", 1, () => -3),
            {
                from: "2026-12-01",
                to: "2026-12-03",
            },
        );
        expect(spec.columns).toEqual(["1.12.", "2.12.", "3.12."]);
        expect(cell(spec, 1, 14)).toBe(-3);
        expect(spec.cells).toHaveLength(1);
    });

    it("keeps the rows of the spring clock change in place", () => {
        // 2026-03-29: local midnight is 22:00 UTC the day before; 03.00 does not exist.
        const spec = hourByDaySpec(hours("2026-03-28T22:00:00Z", 23), {
            from: "2026-03-29",
            to: "2026-03-29",
        });
        expect(spec.cells).toHaveLength(23);
        expect(cell(spec, 0, 2)).toBe(2);
        expect(cell(spec, 0, 3)).toBeUndefined();
        expect(cell(spec, 0, 4)).toBe(3);
        expect(cell(spec, 0, 23)).toBe(22);
    });

    it("keeps the rows of the autumn clock change in place", () => {
        // 2026-10-25: local midnight is 21:00 UTC the day before; 03.00 happens twice.
        const spec = hourByDaySpec(hours("2026-10-24T21:00:00Z", 25), {
            from: "2026-10-25",
            to: "2026-10-25",
        });
        expect(cell(spec, 0, 2)).toBe(2);
        expect(cell(spec, 0, 3)).toBe(3.5);
        expect(cell(spec, 0, 4)).toBe(5);
        expect(cell(spec, 0, 23)).toBe(24);
    });

    it("leaves a missing hour empty and ignores other days", () => {
        const dto = hours("2026-12-02T12:00:00Z", 2, (i) => i);
        dto.fields.temp_c.mean = [null, 1];
        const spec = hourByDaySpec(dto, {
            from: "2026-12-05",
            to: "2026-12-05",
        });
        expect(spec.cells).toEqual([]);
        const other = hourByDaySpec(dto, {
            from: "2026-12-02",
            to: "2026-12-02",
        });
        expect(other.cells).toEqual([[0, 15, 1]]);
    });

    it("names a cell by its day and hour", () => {
        const spec = hourByDaySpec(hours("2026-12-02T12:00:00Z", 1), {
            from: "2026-12-02",
            to: "2026-12-02",
        });
        expect(spec.cellName?.(0, 14)).toBe("ke 2.12. klo 14.00");
    });
});

describe("hourWindow", () => {
    it("covers whole local days, a clock-change day included", () => {
        const w = hourWindow({ from: "2026-03-29", to: "2026-03-29" });
        expect(w.from.toISOString()).toBe("2026-03-28T22:00:00.000Z");
        expect(w.to.toISOString()).toBe("2026-03-29T21:00:00.000Z");
    });
});
