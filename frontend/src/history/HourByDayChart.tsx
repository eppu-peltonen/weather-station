import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Chart, type ChartState } from "../components/Chart";
import { strings } from "../strings";
import type { ChartContext } from "./HistoryCharts";
import {
    HOUR_FIELDS,
    HOUR_MAX_DAYS,
    hourByDaySpec,
    hourWindow,
} from "./hourByDay";
import { dayRange, NO_DAYS } from "./patterns";
import { seriesPath } from "./range";
import { EMPTY_SERIES, type HistorySeriesDto } from "./series";

const s = strings.history.patterns.hourByDay;

/** Heat map P3: the latest days of the range, hour of day against day. */
export function HourByDayChart({ chart }: { chart: ChartContext }) {
    const range = chart.window ? dayRange(chart.window, HOUR_MAX_DAYS) : null;
    const path = range
        ? seriesPath(hourWindow(range), HOUR_FIELDS, "hour")
        : null;
    const series = useQuery({
        queryKey: ["history-series", path],
        queryFn: () => apiGet<HistorySeriesDto>(path ?? ""),
        enabled: path !== null,
    });
    let state: ChartState = { status: "loading" };
    if (series.isError || chart.metaFailed) {
        state = {
            status: "error",
            onRetry: () => {
                if (chart.metaFailed) chart.onMetaRetry();
                if (series.isError) series.refetch();
            },
        };
    } else if (range && series.data) {
        state = { status: "ready", spec: hourByDaySpec(series.data, range) };
    } else if (chart.windowKnown && range === null) {
        state = {
            status: "ready",
            spec: hourByDaySpec(EMPTY_SERIES, NO_DAYS),
        };
    }
    return (
        <>
            <h3>{s.title}</h3>
            <Chart state={state} height="tall" />
            <p className="muted">{s.hint(HOUR_MAX_DAYS)}</p>
        </>
    );
}
