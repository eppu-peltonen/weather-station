import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/stats")({
    component: Stats,
});

function Stats() {
    return (
        <div className="p-2">
            <h3>Tilastot</h3>
        </div>
    );
}
