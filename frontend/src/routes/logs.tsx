import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import * as React from "react"
import { getWeatherLogs } from "../services/weatherService"

const PAGE_SIZE = 50

const toDateString = (date: Date) => date.toISOString().split("T")[0]

const defaultStart = () => {
	const d = new Date()
	d.setDate(d.getDate() - 7)
	return toDateString(d)
}

const defaultEnd = () => {
	const d = new Date()
	d.setDate(d.getDate() + 7)
	return toDateString(d)
}

const Logs = () => {
	const [page, setPage] = React.useState(1)
	const [startDate, setStartDate] = React.useState(defaultStart)
	const [endDate, setEndDate] = React.useState(defaultEnd)
	const [appliedStartDate, setAppliedStartDate] = React.useState(defaultStart)
	const [appliedEndDate, setAppliedEndDate] = React.useState(defaultEnd)

	const { data, isLoading } = useQuery({
		queryKey: ["weatherLogs", page, PAGE_SIZE, appliedStartDate, appliedEndDate],
		queryFn: () =>
			getWeatherLogs({
				page,
				pageSize: PAGE_SIZE,
				startDate: appliedStartDate || undefined,
				endDate: appliedEndDate || undefined,
			}),
	})

	const handleSearch = () => {
		setAppliedStartDate(startDate)
		setAppliedEndDate(endDate)
		setPage(1)
	}

	const handleClear = () => {
		setStartDate(defaultStart)
		setEndDate(defaultEnd)
		setAppliedStartDate(defaultStart)
		setAppliedEndDate(defaultEnd)
		setPage(1)
	}

	const formatDate = (dateStr: string) => {
		const d = new Date(dateStr)
		return d.toLocaleString("fi-FI", {
			day: "numeric",
			month: "numeric",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
		})
	}

	return (
		<div className="paper container container-lg">
			<h2 className="text-center">Lokit</h2>

			<div className="row" style={{ marginBottom: "1rem", alignItems: "end", gap: "0.25rem" }}>
				<div className="sm-3">
					<label htmlFor="startDate">Alkaen</label>
					<input
						id="startDate"
						type="date"
						value={startDate}
						onChange={(e) => setStartDate(e.target.value)}
					/>
				</div>
				<div className="sm-3">
					<label htmlFor="endDate">Asti</label>
					<input
						id="endDate"
						type="date"
						value={endDate}
						onChange={(e) => setEndDate(e.target.value)}
					/>
				</div>
				<div className="sm-4" style={{ display: "flex", gap: "0.5rem" }}>
					<button type="button" className="btn-small" onClick={handleSearch}>
						Hae
					</button>
					<button type="button" className="btn-small btn-secondary-outline" onClick={handleClear}>
						Tyhjennä
					</button>
				</div>
			</div>

			{isLoading && <p>Ladataan...</p>}

			{data && data.data.length === 0 && <p>Ei lokitietoja.</p>}

			{data && data.data.length > 0 && (
				<>
					<table>
						<thead>
							<tr>
								<th>Aika</th>
								<th>Taso</th>
								<th>Viesti</th>
							</tr>
						</thead>
						<tbody>
							{data.data.map((log) => (
								<tr key={log.id}>
									<td style={{ whiteSpace: "nowrap" }}>{formatDate(log.created_at)}</td>
									<td>{log.level}</td>
									<td>{log.log_message}</td>
								</tr>
							))}
						</tbody>
					</table>

					<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
						<span>
							Yhteensä {data.total} lokitietoa. Sivu {data.page} / {data.totalPages}
						</span>
						<div style={{ display: "flex", gap: "0.5rem" }}>
							<button
								type="button"
								className="btn-small"
								disabled={page <= 1}
								onClick={() => setPage((p) => p - 1)}
							>
								Edellinen
							</button>
							<button
								type="button"
								className="btn-small"
								disabled={page >= data.totalPages}
								onClick={() => setPage((p) => p + 1)}
							>
								Seuraava
							</button>
						</div>
					</div>
				</>
			)}
		</div>
	)
}

export const Route = createFileRoute("/logs")({
	component: Logs,
})
