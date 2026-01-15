import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import * as React from "react"
import YearSelector from "../components/YearSelector"
import { months } from "../consts"
import {
	getAvgTempsByYear,
	getWeatherDataYears
} from "../services/weatherService"
import Tabs from "../components/Tabs/Tabs"
import Tab from "../components/Tabs/Tab"
import BarGraph from "../components/BarGraph"
import TabContent from "../components/Tabs/TabContent"

export const Route = createFileRoute("/graph")({
	component: RouteComponent
})

function RouteComponent() {
	const [selectedYear, setSelectedYear] = React.useState<number | null>(null)

	const { data: years, isLoading: yearsLoading } = useQuery({
		queryKey: ["getWeatherDataYears"],
		queryFn: () => getWeatherDataYears()
	})

	const { data: avgTempsByYear, isLoading: dataLoading } = useQuery({
		queryKey: [selectedYear, "getAvgTempsByYear"],
		queryFn: () => getAvgTempsByYear(selectedYear),
		enabled: selectedYear !== null
	})

	React.useEffect(() => {
		if (selectedYear === null && years) {
			setSelectedYear(years[0])
		}
	}, [selectedYear, years])

	const getMonthDisplayName = (monthNumber: number): string => {
		const month = months.find(
			(m) => Number(m.monthNumber) === Number(monthNumber)
		)
		return month ? month.name : String(monthNumber)
	}

	if (yearsLoading || dataLoading) {
		return <div>Ladataan tietoja...</div>
	}

	return (
		<div className="paper container container-lg">
			<h2 className="text-center">Kuvaajat</h2>
			<Tabs defaultTab="tab1">
				<Tab id="tab1">Kuukauden keskilämpötila</Tab>
				<Tab id="tab2">Kuukauden sademäärä</Tab>

				<TabContent id="content1">
					<YearSelector
						selectedYear={selectedYear}
						years={years}
						onYearChange={setSelectedYear}
					/>
					<BarGraph
						data={avgTempsByYear || []}
						dataKey="value"
						xAxisKey="month"
						xAxisFormatter={getMonthDisplayName}
						yAxisLabel="°C"
						barColor="#8884d8"
					/>
				</TabContent>
				<TabContent id="content2">Kuukauden sademäärä</TabContent>
			</Tabs>
		</div>
	)
}
