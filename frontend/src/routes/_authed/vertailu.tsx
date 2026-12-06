import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/States";

export const Route = createFileRoute("/_authed/vertailu")({
    component: () => (
        <>
            <h1>Vertailu</h1>
            <EmptyState
                title="Ei sisältöä vielä"
                hint="Vertailu tulee tähän."
            />
        </>
    ),
});
