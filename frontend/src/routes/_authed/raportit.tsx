import { createFileRoute } from "@tanstack/react-router";
import { RecordsView } from "../../reports/RecordsView";
import { parseSearch } from "../../reports/records";
import { strings } from "../../strings";

const Page = () => {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <>
            <h1>{strings.nav.reports}</h1>
            <RecordsView
                search={search}
                onSearch={(next) => navigate({ search: next })}
            />
        </>
    );
};

export const Route = createFileRoute("/_authed/raportit")({
    validateSearch: parseSearch,
    component: Page,
});
