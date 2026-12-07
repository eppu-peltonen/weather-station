import { createFileRoute } from "@tanstack/react-router";
import { ReportsView } from "../../reports/ReportsView";
import { parseReportsSearch } from "../../reports/search";
import { strings } from "../../strings";

const Page = () => {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <>
            <h1>{strings.nav.reports}</h1>
            <ReportsView
                search={search}
                onSearch={(next) => navigate({ search: next })}
            />
        </>
    );
};

export const Route = createFileRoute("/_station/raportit")({
    validateSearch: parseReportsSearch,
    component: Page,
});
