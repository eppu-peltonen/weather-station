import { createFileRoute } from "@tanstack/react-router";
import { MessagesView } from "../../messages/MessagesView";
import { parseSearch } from "../../messages/messages";
import { strings } from "../../strings";

const Page = () => {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <>
            <h1>{strings.nav.messages}</h1>
            <MessagesView
                search={search}
                onSearch={(next) => navigate({ search: next })}
            />
        </>
    );
};

export const Route = createFileRoute("/_authed/sanomat")({
    validateSearch: parseSearch,
    component: Page,
});
