import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import * as React from "react"
import { getInboundMessages, getInboundMessageDetail } from "../services/weatherService"
import type { InboundMessageDetailDto } from "../dtos"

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

const formatJson = (json: string | null) => {
	if (!json) return "–"
	try {
		return JSON.stringify(JSON.parse(json), null, 2)
	} catch {
		return json
	}
}

const MessageDetailModal = ({
	detail,
	onClose,
}: {
	detail: InboundMessageDetailDto
	onClose: () => void
}) => {
	return (
		<div
			style={{
				position: "fixed",
				inset: 0,
				background: "rgba(0,0,0,0.5)",
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				zIndex: 1000,
			}}
			onClick={onClose}
			onKeyDown={(e) => e.key === "Escape" && onClose()}
		>
			<div
				className="paper"
				style={{
					background: "white",
					maxWidth: "800px",
					width: "90%",
					maxHeight: "80vh",
					overflow: "auto",
					padding: "2rem",
					borderRadius: "4px",
				}}
				onClick={(e) => e.stopPropagation()}
				onKeyDown={() => {}}
			>
				<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
					<h3 style={{ margin: 0 }}>Sanoma – {formatDate(detail.created_at)}</h3>
					<button type="button" className="btn-small btn-secondary-outline" onClick={onClose}>
						Sulje
					</button>
				</div>

				<h4>Viesti (JSON)</h4>
				<pre
					style={{
						background: "#f5f5f5",
						padding: "1rem",
						borderRadius: "4px",
						overflow: "auto",
						maxHeight: "300px",
						fontSize: "0.85rem",
						whiteSpace: "pre-wrap",
						wordBreak: "break-all",
					}}
				>
					{formatJson(detail.message)}
				</pre>

				{detail.errors.length > 0 && (
					<>
						<h4>Virheet ({detail.errors.length})</h4>
						<table>
							<thead>
								<tr>
									<th>Aika</th>
									<th>Taso</th>
									<th>Viesti</th>
								</tr>
							</thead>
							<tbody>
								{detail.errors.map((err) => (
									<tr key={err.id}>
										<td style={{ whiteSpace: "nowrap" }}>{formatDate(err.created_at)}</td>
										<td>{err.level}</td>
										<td>{err.log_message}</td>
									</tr>
								))}
							</tbody>
						</table>
					</>
				)}

				{detail.errors.length === 0 && <p>Ei virheitä.</p>}
			</div>
		</div>
	)
}

const Sanomat = () => {
	const [page, setPage] = React.useState(1)
	const [startDate, setStartDate] = React.useState(defaultStart)
	const [endDate, setEndDate] = React.useState(defaultEnd)
	const [appliedStartDate, setAppliedStartDate] = React.useState(defaultStart)
	const [appliedEndDate, setAppliedEndDate] = React.useState(defaultEnd)
	const [selectedId, setSelectedId] = React.useState<number | null>(null)

	const { data, isLoading } = useQuery({
		queryKey: ["inboundMessages", page, PAGE_SIZE, appliedStartDate, appliedEndDate],
		queryFn: () =>
			getInboundMessages({
				page,
				pageSize: PAGE_SIZE,
				startDate: appliedStartDate || undefined,
				endDate: appliedEndDate || undefined,
			}),
	})

	const { data: detail, isLoading: detailLoading } = useQuery({
		queryKey: ["inboundMessageDetail", selectedId],
		queryFn: () => getInboundMessageDetail(selectedId!),
		enabled: selectedId !== null,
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

	return (
		<div className="paper container container-lg">
			<h2 className="text-center">Sanomat</h2>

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

			{data && data.data.length === 0 && <p>Ei sanomia.</p>}

			{data && data.data.length > 0 && (
				<>
					<table>
						<thead>
							<tr>
								<th>Aika</th>
								<th>Virheitä</th>
							</tr>
						</thead>
						<tbody>
							{data.data.map((msg) => (
								<tr
									key={msg.id}
									onClick={() => setSelectedId(msg.id)}
									style={{ cursor: "pointer" }}
								>
									<td style={{ whiteSpace: "nowrap" }}>{formatDate(msg.created_at)}</td>
									<td>
										{msg.error_count > 0 ? (
											<span style={{ color: "red", fontWeight: "bold" }}>{msg.error_count}</span>
										) : (
											"0"
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>

					<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
						<span>
							Yhteensä {data.total} sanomaa. Sivu {data.page} / {data.totalPages}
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

			{selectedId !== null && detailLoading && (
				<div
					style={{
						position: "fixed",
						inset: 0,
						background: "rgba(0,0,0,0.5)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						zIndex: 1000,
					}}
				>
					<div className="paper" style={{ background: "white", padding: "2rem" }}>
						<p>Ladataan...</p>
					</div>
				</div>
			)}

			{selectedId !== null && detail && (
				<MessageDetailModal detail={detail} onClose={() => setSelectedId(null)} />
			)}
		</div>
	)
}

export const Route = createFileRoute("/logs")({
	component: Sanomat,
})
