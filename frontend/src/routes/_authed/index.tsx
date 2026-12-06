import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/States";
import { strings } from "../../strings";

export const Route = createFileRoute("/_authed/")({
    component: () => (
        <>
            <h1>{strings.nav.now}</h1>
            <EmptyState
                title={strings.views.nowEmpty}
                hint={strings.views.nowHint}
            />
        </>
    ),
});
