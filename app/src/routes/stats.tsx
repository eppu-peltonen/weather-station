import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/stats")({
    component: Stats,
});

function Stats() {
    return (
        <div className="paper container container-lg">
            <h2>Tilastot</h2>
            <p>
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras
                lorem lectus, lobortis a nibh non, luctus luctus erat posuere.
                Curabitur ac turpis aliquam, malesuada elit suscipit, blandit
                dolor.
            </p>
        </div>
    );
}
