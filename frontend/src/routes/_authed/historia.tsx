import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/States";

export const Route = createFileRoute("/_authed/historia")({
    component: () => (
        <>
            <h1>Historia</h1>
            <EmptyState
                title="Ei sisältöä vielä"
                hint="Historia tulee tähän."
            />
        </>
    ),
});
