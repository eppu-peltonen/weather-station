import { createFileRoute } from "@tanstack/react-router";
import MonthlyAverageTemperatureStats from "../components/MonthlyAverageTemperatureStats";

const Stats = () => {
    return (
        <div className="paper container container-lg">
            <h2 className="text-center">Tilastot</h2>
            <div className="row flex-spaces tabs margin-top-small">
                <input id="tab1" type="radio" name="tabs" defaultChecked />
                <label htmlFor="tab1">Lämpötila</label>

                <input id="tab2" type="radio" name="tabs" />
                <label htmlFor="tab2">Sademäärä</label>

                <input id="tab3" type="radio" name="tabs" />
                <label htmlFor="tab3">Tab 3</label>

                <input id="tab4" type="radio" name="tabs" />
                <label htmlFor="tab4">Tab 4</label>

                <div className="content" id="content1">
                    <MonthlyAverageTemperatureStats />
                </div>

                <div className="content" id="content2">
                    <MonthlyAverageTemperatureStats />
                </div>
            </div>
        </div>
    );
};

export const Route = createFileRoute("/stats")({
    component: Stats,
});
