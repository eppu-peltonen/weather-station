import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { UnauthorizedError } from "../api";
import { getMe, meQueryKey } from "../auth";
import { Navigation } from "../components/Navigation";
import { loadStationZone } from "../meta";

const Shell = () => (
    <>
        <Navigation />
        <main className="container page">
            <Outlet />
        </main>
    </>
);

// Route guard: every route under `_authed/` needs a signed-in user, and gets the station's
// time zone before it renders.
export const Route = createFileRoute("/_authed")({
    component: Shell,
    beforeLoad: async ({ context }) => {
        try {
            await context.queryClient.fetchQuery({
                queryKey: meQueryKey,
                queryFn: getMe,
                staleTime: 30_000,
            });
            await loadStationZone(context.queryClient);
        } catch (error) {
            if (error instanceof UnauthorizedError) {
                throw redirect({ to: "/login" });
            }
            throw error;
        }
    },
});
