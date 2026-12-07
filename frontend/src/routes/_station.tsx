import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Navigation } from "../components/Navigation";
import { loadStationZone } from "../meta";

const Shell = () => (
    <>
        <Navigation />
        <main className="page">
            <Outlet />
        </main>
    </>
);

// The pages that show the station, open to anyone: each gets the station's time zone before
// it renders. A page that needs a signed-in user sits under `_station/_authed/`.
export const Route = createFileRoute("/_station")({
    component: Shell,
    beforeLoad: ({ context }) => loadStationZone(context.queryClient),
});
