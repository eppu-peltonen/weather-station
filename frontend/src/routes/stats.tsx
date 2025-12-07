import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import MonthlyStatContainer from "../components/MonthlyStatContainer";
import MonthSelector from "../components/MonthSelector";
import { type Month, measureLookup, months, unitsLookup } from "../consts";
import {
    getMonthlyAverageTemperatures,
    getMonthlyAvgIndoorTemps,
    getMonthlyRain,
} from "../services/weatherService";

const Stats = () => {
    const [selectedMonth, setSelectedMonth] = React.useState<Month>(months[0]);

    const { data: monthlyAvgTemperatures } = useQuery({
        queryKey: [selectedMonth.monthNumber, "getMonthlyAverageTemperatures"],
        queryFn: () => getMonthlyAverageTemperatures(selectedMonth.monthNumber),
    });

    const { data: monthlyAvgIndoorTemps } = useQuery({
        queryKey: [selectedMonth.monthNumber, "getMonthlyAvgIndoorTemps"],
        queryFn: () => getMonthlyAvgIndoorTemps(selectedMonth.monthNumber),
    });

    const { data: monthlyRain } = useQuery({
        queryKey: [selectedMonth.monthNumber, "getMonthlyRain"],
        queryFn: () => getMonthlyRain(selectedMonth.monthNumber),
    });

    return (
        <div className="paper container container-lg">
            <h2 className="text-center">Tilastot</h2>
            <div className="row flex-spaces tabs margin-top-small">
                <input id="tab1" type="radio" name="tabs" defaultChecked />
                <label htmlFor="tab1">Kuukausilämpötila</label>

                <input id="tab2" type="radio" name="tabs" />
                <label htmlFor="tab2">Sademäärä</label>

                <input id="tab3" type="radio" name="tabs" />
                <label htmlFor="tab3">Tab 3</label>

                <input id="tab4" type="radio" name="tabs" />
                <label htmlFor="tab4">Tab 4</label>

                <div className="content" id="content1">
                    <MonthSelector
                        selectedMonth={selectedMonth}
                        onMonthChange={setSelectedMonth}
                    />
                    <MonthlyStatContainer
                        measure={measureLookup.temperature}
                        unit={unitsLookup.celsius}
                        selectedMonth={selectedMonth}
                        dataSource={monthlyAvgTemperatures}
                    />
                    <MonthlyStatContainer
                        measure={measureLookup.indoorTemperature}
                        unit={unitsLookup.celsius}
                        selectedMonth={selectedMonth}
                        dataSource={monthlyAvgIndoorTemps}
                    />
                </div>
                <div className="content" id="content2">
                    <MonthSelector
                        selectedMonth={selectedMonth}
                        onMonthChange={setSelectedMonth}
                    />
                    <MonthlyStatContainer
                        measure={measureLookup.rainfall}
                        unit={unitsLookup.mm}
                        selectedMonth={selectedMonth}
                        dataSource={monthlyRain}
                    />
                </div>
                <div className="content" id="content3">
                    Tab 3
                </div>
                <div className="content" id="content4">
                    Tab 4
                </div>
            </div>
        </div>
    );
};

export const Route = createFileRoute("/stats")({
    component: Stats,
});
