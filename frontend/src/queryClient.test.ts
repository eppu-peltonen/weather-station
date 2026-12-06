import { describe, expect, it, vi } from "vitest";
import { ApiError, UnauthorizedError } from "./api";
import { createQueryClient } from "./queryClient";

async function failWith(error: Error, onUnauthorized: () => void) {
    const client = createQueryClient(onUnauthorized);
    await client
        .fetchQuery({
            queryKey: ["x"],
            queryFn: () => Promise.reject(error),
            retry: false,
        })
        .catch(() => undefined);
}

describe("createQueryClient", () => {
    it("calls onUnauthorized once when a query gets a 401", async () => {
        const onUnauthorized = vi.fn();

        await failWith(new UnauthorizedError(), onUnauthorized);

        expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    it("does not call onUnauthorized for other errors", async () => {
        const onUnauthorized = vi.fn();

        await failWith(new ApiError(500), onUnauthorized);

        expect(onUnauthorized).not.toHaveBeenCalled();
    });
});
