import { createFileRoute } from "@tanstack/react-router";
import { CoverageChart } from "../../../messages/CoverageChart";
import { MessagesView } from "../../../messages/MessagesView";
import { parseSearch } from "../../../messages/messages";
import { strings } from "../../../strings";

const Page = () => {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <>
            <h1>{strings.nav.messages}</h1>
            <CoverageChart />
            <MessagesView
                search={search}
                onSearch={(next) => navigate({ search: next })}
            />
        </>
    );
};

export const Route = createFileRoute("/_station/_authed/sanomat")({
    validateSearch: parseSearch,
    component: Page,
});
