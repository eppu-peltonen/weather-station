import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "./queryClient";
import { routeTree } from "./routeTree.gen";

/** The backend as a visitor sees it: no session, and meta without the indoor readings. */
function visitorBackend() {
    vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) =>
            url.endsWith("/auth/me")
                ? Response.json({ message: "Unauthorized" }, { status: 401 })
                : Response.json({
                      first: null,
                      measures: ["temp_c"],
                      time_zone: "Europe/Helsinki",
                  }),
        ),
    );
}

/**
 * Opens a path the way a visitor following a link does, and returns where they end up once
 * the router is idle on a page it has loaded.
 */
async function open(path: string) {
    vi.stubGlobal("window", globalThis);
    const router = createRouter({
        routeTree,
        context: { queryClient: createQueryClient(() => undefined) },
        history: createMemoryHistory({ initialEntries: [path] }),
        // Tests run without a document, which the router would take for a server.
        isServer: false,
    });
    // RouterProvider loads on each history change; with nothing rendered, the test does.
    router.history.subscribe(() => router.load());
    await router.load();
    await vi.waitFor(() => {
        expect(router.state.status).toBe("idle");
        expect(router.state.location.href).toBe(router.history.location.href);
        expect(router.state.matches.at(-1)?.status).toBe("success");
    });
    return router.state.location;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("a signed-out visitor", () => {
    it.each([
        "/",
        "/historia",
        "/vertailu",
        "/raportit",
    ])("opens %s without a redirect", async (path) => {
        visitorBackend();

        expect((await open(path)).pathname).toBe(path);
    });

    it("is sent from /sanomat to the login page, which returns there", async () => {
        visitorBackend();

        const location = await open("/sanomat");

        expect(location.pathname).toBe("/login");
        expect(location.search).toEqual({ from: "/sanomat" });
    });
});

describe("a signed-in user", () => {
    it("opens /sanomat", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string) =>
                url.endsWith("/auth/me")
                    ? Response.json({ username: "tester" })
                    : Response.json({
                          measures: [],
                          time_zone: "Europe/Helsinki",
                      }),
            ),
        );

        expect((await open("/sanomat")).pathname).toBe("/sanomat");
    });
});
