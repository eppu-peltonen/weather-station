import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/States";

export const Route = createFileRoute("/_authed/")({
    component: () => (
        <>
            <h1>Nyt</h1>
            <EmptyState
                title="Ei havaintoja vielä"
                hint="Mittaukset ilmestyvät tähän."
            />
        </>
    ),
});
