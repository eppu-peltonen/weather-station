import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { HistoryChart } from "./HistoryChart";
import { HUMIDITY_FIELDS, humiditySpec } from "./humidity";
import { PRESSURE_FIELDS, pressureSpec } from "./pressure";
import { RangeControls } from "./RangeControls";
import { RAIN_FIELDS, rainSpec } from "./rain";
import { type HistorySearch, resolveWindow } from "./range";
import { TEMPERATURE_FIELDS, temperatureSpec } from "./temperature";
import { WIND_FIELDS, windSpec } from "./wind";

type MetaDto = { first: string | null };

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
    const chart = {
        window,
        windowKnown: meta.isSuccess,
        metaFailed: meta.isError,
        onMetaRetry: () => meta.refetch(),
    };
    return (
        <>
            <RangeControls
                search={search}
                window={window}
                now={now}
                onSearch={onSearch}
            />
            <HistoryChart
                {...chart}
                fields={TEMPERATURE_FIELDS}
                toSpec={temperatureSpec}
            />
            <HistoryChart {...chart} fields={RAIN_FIELDS} toSpec={rainSpec} />
            <HistoryChart {...chart} fields={WIND_FIELDS} toSpec={windSpec} />
            <HistoryChart
                {...chart}
                fields={PRESSURE_FIELDS}
                toSpec={pressureSpec}
            />
            <HistoryChart
                {...chart}
                fields={HUMIDITY_FIELDS}
                toSpec={humiditySpec}
            />
        </>
    );
}
