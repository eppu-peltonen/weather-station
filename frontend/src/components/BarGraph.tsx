import {
	Bar,
	BarChart,
	CartesianGrid,
	Label,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis
} from "recharts"

interface BarGraphProps {
	data: any[]
	dataKey: string
	xAxisKey: string
	xAxisFormatter?: (value: any) => string
	yAxisLabel?: string
	barColor?: string
}

const BarGraph = ({
	data,
	dataKey,
	xAxisKey,
	xAxisFormatter,
	yAxisLabel,
	barColor
}: BarGraphProps) => {
	return (
		<ResponsiveContainer width="100%" height={400}>
			<BarChart data={data}>
				<CartesianGrid strokeDasharray="3 3" />
				<XAxis dataKey={xAxisKey} tickFormatter={xAxisFormatter} />
				<YAxis>
					{yAxisLabel && <Label value={yAxisLabel} position="insideLeft" />}
				</YAxis>
				<Bar
					dataKey={dataKey}
					fill={barColor || "#8884d8"}
					isAnimationActive={true}
				/>
				<Tooltip />
			</BarChart>
		</ResponsiveContainer>
	)
}

export default BarGraph
