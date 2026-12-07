import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import { getSession, loginReturn, logout } from "./auth";

function respond(status: number) {
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response("{}", { status })),
    );
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("logout", () => {
    it("succeeds when the session has already expired (401)", async () => {
        respond(401);

        await expect(logout()).resolves.toBeUndefined();
    });

    it("still fails on other errors", async () => {
        respond(500);

        await expect(logout()).rejects.toBeInstanceOf(ApiError);
    });
});

describe("getSession", () => {
    it("answers null for a visitor instead of failing", async () => {
        respond(401);

        await expect(getSession()).resolves.toBeNull();
    });

    it("still fails on other errors", async () => {
        respond(500);

        await expect(getSession()).rejects.toBeInstanceOf(ApiError);
    });
});

describe("loginReturn", () => {
    it("returns to the page the person came from", () => {
        expect(loginReturn("/historia?range=7d")).toBe("/historia?range=7d");
        expect(loginReturn("/sanomat")).toBe("/sanomat");
    });

    it("returns to the Nyt view without a page, or with one off this site", () => {
        for (const from of [
            undefined,
            "",
            "https://example.com/",
            "//example.com/",
            "/\\example.com",
            "/login",
            42,
        ]) {
            expect(loginReturn(from)).toBe("/");
        }
    });
});
