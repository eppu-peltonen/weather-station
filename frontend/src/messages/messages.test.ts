import { describe, expect, it } from "vitest";
import {
    messagesPath,
    parseSearch,
    prettyMessage,
    resolveQuery,
} from "./messages";

describe("parseSearch", () => {
    it("keeps valid values", () => {
        expect(
            parseSearch({ page: "3", from: "2026-12-01", to: "2026-12-05" }),
        ).toEqual({
            page: 3,
            from: "2026-12-01",
            to: "2026-12-05",
        });
    });
    it("drops malformed values", () => {
        expect(parseSearch({ page: "x", from: "ti", to: 5 })).toEqual({
            page: undefined,
            from: undefined,
            to: undefined,
        });
        expect(parseSearch({ page: 0 }).page).toBeUndefined();
        expect(parseSearch({ page: 1.5 }).page).toBeUndefined();
    });
});

describe("resolveQuery", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    it("defaults to a week either side of today on page 1", () => {
        expect(resolveQuery({}, now)).toEqual({
            page: 1,
            from: "2026-11-29",
            to: "2026-12-13",
        });
    });
    it("prefers what the URL holds", () => {
        expect(resolveQuery({ page: 2, from: "2026-01-01" }, now)).toEqual({
            page: 2,
            from: "2026-01-01",
            to: "2026-12-13",
        });
    });
});

describe("messagesPath", () => {
    it("carries paging and both dates", () => {
        expect(
            messagesPath({ page: 2, from: "2026-12-01", to: "2026-12-05" }),
        ).toBe(
            "/messages?page=2&pageSize=50&startDate=2026-12-01&endDate=2026-12-05",
        );
    });
});

describe("prettyMessage", () => {
    it("indents JSON, passes other text through, and shows missing as null", () => {
        expect(prettyMessage('{"a":1}')).toBe('{\n  "a": 1\n}');
        expect(prettyMessage("not json")).toBe("not json");
        expect(prettyMessage(null)).toBeNull();
    });
});
