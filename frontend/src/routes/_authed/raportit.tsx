import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/States";
import { strings } from "../../strings";

export const Route = createFileRoute("/_authed/raportit")({
    component: () => (
        <>
            <h1>{strings.nav.reports}</h1>
            <EmptyState
                title={strings.views.emptyTitle}
                hint={strings.views.reportsHint}
            />
        </>
    ),
});
