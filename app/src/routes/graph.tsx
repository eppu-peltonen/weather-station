import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/graph")({
    component: RouteComponent,
});

function RouteComponent() {
    return (
        <div className="p-2">
            <h3>Kuvaajat</h3>
        </div>
    );
}
