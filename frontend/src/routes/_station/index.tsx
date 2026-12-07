import { createFileRoute } from "@tanstack/react-router";
import { NowView } from "../../now/NowView";
import { strings } from "../../strings";

export const Route = createFileRoute("/_station/")({
    component: () => (
        <>
            <h1>{strings.nav.now}</h1>
            <NowView />
        </>
    ),
});
