import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Label,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import YearSelector from "../components/YearSelector";
import { months } from "../consts";
import {
    getAvgTempsByYear,
    getWeatherDataYears,
} from "../services/weatherService";

export const Route = createFileRoute("/graph")({
    component: RouteComponent,
});

function RouteComponent() {
    const [selectedYear, setSelectedYear] = React.useState<number | null>(null);

    const { data: years, isLoading: yearsLoading } = useQuery({
        queryKey: ["getWeatherDataYears"],
        queryFn: () => getWeatherDataYears(),
    });

    const { data: avgTempsByYear, isLoading: dataLoading } = useQuery({
        queryKey: [selectedYear, "getAvgTempsByYear"],
        queryFn: () => getAvgTempsByYear(selectedYear),
        enabled: selectedYear !== null,
    });

    React.useEffect(() => {
        if (selectedYear === null && years) {
            setSelectedYear(years[0]);
        }
    }, [selectedYear, years]);

    const getMonthDisplayName = (monthNumber: number): string => {
        const month = months.find(
            (m) => Number(m.monthNumber) === Number(monthNumber),
        );
        return month ? month.name : String(monthNumber);
    };

    if (yearsLoading || dataLoading) {
        return <div>Ladataan tietoja...</div>;
    }

    return (
        <div className="paper container container-lg">
            <h2>Kuvaajat</h2>
            <div className="paper container">
                <YearSelector
                    selectedYear={selectedYear}
                    years={years}
                    onYearChange={setSelectedYear}
                />
                <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={avgTempsByYear}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                            dataKey="month"
                            tickFormatter={getMonthDisplayName}
                        />
                        <YAxis>
                            <Label value="°C" position="insideLeft" />
                        </YAxis>
                        <Bar
                            dataKey="value"
                            fill="#8884d8"
                            isAnimationActive={true}
                        />
                        <Tooltip />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
