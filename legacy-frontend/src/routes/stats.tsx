import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import * as React from "react"
import MonthlyStatContainer from "../components/MonthlyStatContainer"
import MonthSelector from "../components/MonthSelector"
import { type Month, measureLookup, months, unitsLookup } from "../consts"
import {
	getMonthlyAverageTemperatures,
	getMonthlyAvgIndoorTemps,
	getMonthlyRain
} from "../services/weatherService"
import Tab from "../components/Tabs/Tab"
import TabContent from "../components/Tabs/TabContent"
import Tabs from "../components/Tabs/Tabs"

const Stats = () => {
	const [selectedMonth, setSelectedMonth] = React.useState<Month>(months[0])

	const { data: monthlyAvgTemperatures } = useQuery({
		queryKey: [selectedMonth.monthNumber, "getMonthlyAverageTemperatures"],
		queryFn: () => getMonthlyAverageTemperatures(selectedMonth.monthNumber)
	})

	const { data: monthlyAvgIndoorTemps } = useQuery({
		queryKey: [selectedMonth.monthNumber, "getMonthlyAvgIndoorTemps"],
		queryFn: () => getMonthlyAvgIndoorTemps(selectedMonth.monthNumber)
	})

	const { data: monthlyRain } = useQuery({
		queryKey: [selectedMonth.monthNumber, "getMonthlyRain"],
		queryFn: () => getMonthlyRain(selectedMonth.monthNumber)
	})

	return (
		<div className="paper container container-lg">
			<h2 className="text-center">Tilastot</h2>
			<Tabs defaultTab="tab1">
				<Tab id="tab1">Kuukausilämpltila</Tab>
				<Tab id="tab2">Sademäärä</Tab>
				<Tab id="tab3">Tab 3</Tab>
				<Tab id="tab4">Tab 4</Tab>

				<TabContent id="content1">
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
				</TabContent>

				<TabContent id="content2">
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
				</TabContent>

				<TabContent id="content3">Tab 3</TabContent>
				<TabContent id="content4">Tab 4</TabContent>
			</Tabs>
		</div>
	)
}

export const Route = createFileRoute("/stats")({
	component: Stats
})
