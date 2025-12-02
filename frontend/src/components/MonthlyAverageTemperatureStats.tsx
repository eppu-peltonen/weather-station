import { useQuery } from "@tanstack/react-query";
import * as React from "react";
import { type Month, months } from "../consts";
import { getMonthlyAverageTemperatures } from "../services/weatherService";

type Props = {};

const MonthlyAverageTemperatureStats = () => {
    const [selectedMonth, setSelectedMonth] = React.useState<Month>(months[0]);

    const { data: monthlyAvgTemperatures } = useQuery({
        queryKey: [selectedMonth.monthNumber],
        queryFn: () => getMonthlyAverageTemperatures(selectedMonth.monthNumber),
    });

    return (
        <div className="paper container margin-top">
            <div className="row flex-spaces">
                <h4>Kuukauden keskilämpötilat</h4>
                <select id="month-select">
                    {months.map((month, _index) => (
                        <option
                            key={month.monthNumber}
                            value={selectedMonth.name}
                            onClick={() => setSelectedMonth(month)}
                        >
                            {month.name}
                        </option>
                    ))}
                </select>
            </div>
            {monthlyAvgTemperatures?.length === 0 ? (
                <p>Ei tietoja saatavilla.</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>Vuosi</th>
                            <th>Keskilämpötila °C</th>
                        </tr>
                    </thead>
                    <tbody>
                        {monthlyAvgTemperatures?.map((entry) => (
                            <tr key={entry.year}>
                                <td>{entry.year}</td>
                                <td>{entry.avgTempC.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default MonthlyAverageTemperatureStats;
