import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { UnauthorizedError } from "../api";
import { getMe, meQueryKey } from "../auth";

// Route guard: every route under `_authed/` needs a signed-in user.
export const Route = createFileRoute("/_authed")({
    component: Outlet,
    beforeLoad: async ({ context }) => {
        try {
            await context.queryClient.fetchQuery({
                queryKey: meQueryKey,
                queryFn: getMe,
                staleTime: 30_000,
            });
        } catch (error) {
            if (error instanceof UnauthorizedError) {
                throw redirect({ to: "/login" });
            }
            throw error;
        }
    },
});
