import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import type { ChartSpec } from "../chart/types";
import { Chart, type ChartState } from "../components/Chart";
import { seriesPath, type Window } from "./range";
import { EMPTY_SERIES, type HistorySeriesDto } from "./series";

/** The Historia charts share one time axis, so one crosshair. */
const CROSSHAIR_GROUP = "history";

/** One history chart: fetches its fields for the window and draws them. */
export function HistoryChart({
    window,
    windowKnown,
    fields,
    toSpec,
    metaFailed,
    onMetaRetry,
    absent = false,
    emptyTitle,
}: {
    window: Window | null;
    /** The window is settled: an empty one means there is nothing to show. */
    windowKnown: boolean;
    fields: string[];
    toSpec: (dto: HistorySeriesDto) => ChartSpec;
    metaFailed: boolean;
    onMetaRetry: () => void;
    /** The station never recorded this measure: draw nothing and fetch nothing. */
    absent?: boolean;
    emptyTitle?: string;
}) {
    const path = !absent && window ? seriesPath(window, fields) : null;
    const series = useQuery({
        queryKey: ["history-series", path],
        queryFn: () => apiGet<HistorySeriesDto>(path ?? ""),
        enabled: path !== null,
    });
    let state: ChartState = { status: "loading" };
    if (absent) {
        state = { status: "ready", spec: toSpec(EMPTY_SERIES) };
    } else if (series.isError || metaFailed) {
        state = {
            status: "error",
            onRetry: () => {
                if (metaFailed) onMetaRetry();
                if (series.isError) series.refetch();
            },
        };
    } else if (series.data) {
        state = { status: "ready", spec: toSpec(series.data) };
    } else if (windowKnown && window === null) {
        state = { status: "ready", spec: toSpec(EMPTY_SERIES) };
    }
    return (
        <Chart
            state={state}
            height="tall"
            group={CROSSHAIR_GROUP}
            emptyTitle={emptyTitle}
        />
    );
}
