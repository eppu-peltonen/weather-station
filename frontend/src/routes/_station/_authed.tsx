import { createFileRoute, redirect } from "@tanstack/react-router";
import { sessionQuery } from "../../auth";

// Route guard: every route under `_authed/` needs a signed-in user; a visitor goes to the
// login page, which returns here after signing in.
export const Route = createFileRoute("/_station/_authed")({
    beforeLoad: async ({ context, location }) => {
        const me = await context.queryClient.fetchQuery(sessionQuery);
        if (!me) {
            throw redirect({ to: "/login", search: { from: location.href } });
        }
    },
});
