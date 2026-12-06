import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import { logout } from "./auth";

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
