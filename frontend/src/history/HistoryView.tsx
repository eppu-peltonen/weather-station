import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Chart, type ChartState } from "../components/Chart";
import { RangeControls } from "./RangeControls";
import { type HistorySearch, resolveWindow, seriesPath } from "./range";
import {
    type HistorySeriesDto,
    TEMPERATURE_FIELDS,
    temperatureSpec,
} from "./temperature";

type MetaDto = { first: string | null };

const EMPTY: HistorySeriesDto = { bucket: "raw", t: [], fields: {} };

/** The Historia view: the range controls and the charts of the chosen span. */
export function HistoryView({
    search,
    onSearch,
}: {
    search: HistorySearch;
    onSearch: (next: HistorySearch) => void;
}) {
    const now = new Date();
    const meta = useQuery({
        queryKey: ["meta"],
        queryFn: () => apiGet<MetaDto>("/meta"),
        enabled: search.range === "all",
    });
    const first = meta.data?.first ? Date.parse(meta.data.first) : null;
    const window = resolveWindow(search, now, first);
    const path = window && seriesPath(window, TEMPERATURE_FIELDS);
    const series = useQuery({
        queryKey: ["history-series", path],
        queryFn: () => apiGet<HistorySeriesDto>(path ?? ""),
        enabled: path !== null,
    });
    const retry = () => {
        if (meta.isError) meta.refetch();
        if (series.isError) series.refetch();
    };
    let state: ChartState = { status: "loading" };
    if (series.isError || meta.isError) {
        state = { status: "error", onRetry: retry };
    } else if (series.data) {
        state = { status: "ready", spec: temperatureSpec(series.data) };
    } else if (meta.isSuccess && window === null) {
        state = { status: "ready", spec: temperatureSpec(EMPTY) };
    }
    return (
        <>
            <RangeControls
                search={search}
                window={window}
                now={now}
                onSearch={onSearch}
            />
            <Chart state={state} height="tall" />
        </>
    );
}
