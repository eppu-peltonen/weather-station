import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/States";

export const Route = createFileRoute("/_authed/sanomat")({
    component: () => (
        <>
            <h1>Sanomat</h1>
            <EmptyState
                title="Ei sisältöä vielä"
                hint="Sanomat tulevat tähän."
            />
        </>
    ),
});
