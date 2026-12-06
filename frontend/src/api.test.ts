import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiGet, apiPost, UnauthorizedError } from "./api";

function respond(status: number, body: unknown = {}) {
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response(JSON.stringify(body), { status })),
    );
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("api client", () => {
    it("returns the parsed body and sends the session cookie", async () => {
        respond(200, { username: "eppu" });

        await expect(apiGet("/auth/me")).resolves.toEqual({ username: "eppu" });
        expect(fetch).toHaveBeenCalledWith("/api/auth/me", {
            credentials: "include",
        });
    });

    it("posts JSON", async () => {
        respond(200, {});

        await apiPost("/auth/login", { username: "a", password: "b" });

        expect(fetch).toHaveBeenCalledWith(
            "/api/auth/login",
            expect.objectContaining({
                method: "POST",
                body: JSON.stringify({ username: "a", password: "b" }),
            }),
        );
    });

    it("throws UnauthorizedError on 401", async () => {
        respond(401);

        await expect(apiGet("/auth/me")).rejects.toBeInstanceOf(
            UnauthorizedError,
        );
        await expect(apiPost("/auth/login", {})).rejects.toBeInstanceOf(
            UnauthorizedError,
        );
    });

    it("throws ApiError with the status on other failures", async () => {
        respond(500);

        const error = await apiGet("/x").catch((e: unknown) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(500);
    });
});
