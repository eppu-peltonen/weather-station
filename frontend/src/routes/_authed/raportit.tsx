import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/States";

export const Route = createFileRoute("/_authed/raportit")({
    component: () => (
        <>
            <h1>Raportit</h1>
            <EmptyState
                title="Ei sisältöä vielä"
                hint="Raportit tulevat tähän."
            />
        </>
    ),
});
