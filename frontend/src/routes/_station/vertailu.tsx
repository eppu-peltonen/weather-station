import { createFileRoute } from "@tanstack/react-router";
import { CompareView } from "../../compare/CompareView";
import { parseCompareSearch } from "../../compare/monthTemperature";
import { strings } from "../../strings";

const Page = () => {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <>
            <h1>{strings.nav.compare}</h1>
            <CompareView
                search={search}
                onSearch={(next) => navigate({ search: next })}
            />
        </>
    );
};

export const Route = createFileRoute("/_station/vertailu")({
    validateSearch: parseCompareSearch,
    component: Page,
});
