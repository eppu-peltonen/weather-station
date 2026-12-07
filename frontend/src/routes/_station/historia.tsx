import { createFileRoute } from "@tanstack/react-router";
import { HistoryView } from "../../history/HistoryView";
import { parseSearch } from "../../history/range";
import { strings } from "../../strings";

const Page = () => {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <>
            <h1>{strings.nav.history}</h1>
            <HistoryView
                search={search}
                onSearch={(next) => navigate({ search: next })}
            />
        </>
    );
};

export const Route = createFileRoute("/_station/historia")({
    validateSearch: parseSearch,
    component: Page,
});
