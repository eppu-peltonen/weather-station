import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiGet } from "../api";
import { Chart, type ChartState } from "../components/Chart";
import { type DailyDto, dailyPath } from "../daily";
import { useMeta } from "../meta";
import { strings } from "../strings";
import { coverageRange, coverageSpec } from "./coverage";

/** Rows received per day over the whole history, so that its gaps are visible. */
export function CoverageChart() {
    const [now] = useState(() => new Date());
    const meta = useMeta();
    const range = meta.data ? coverageRange(meta.data.first, now) : null;
    const daily = useQuery({
        queryKey: ["daily", range],
        queryFn: () => apiGet<DailyDto[]>(range ? dailyPath(range) : ""),
        enabled: range !== null,
    });
    let state: ChartState = { status: "loading" };
    if (meta.isError || daily.isError) {
        state = {
            status: "error",
            onRetry: () => (meta.isError ? meta.refetch() : daily.refetch()),
        };
    } else if (meta.data && (range === null || daily.data)) {
        state = {
            status: "ready",
            spec: coverageSpec(daily.data ?? [], range),
        };
    }
    return (
        <>
            <Chart state={state} />
            <p className="muted">{strings.messages.coverage.hint}</p>
        </>
    );
}
