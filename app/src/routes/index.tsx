import { createFileRoute } from "@tanstack/react-router";

const App = () => {
    return (
        <div className="p-2">
            <h3>Etusivu</h3>
        </div>
    );
};

export const Route = createFileRoute("/")({
    component: App,
});
