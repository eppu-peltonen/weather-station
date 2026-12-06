import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { strings } from "../strings";
import { HistoryChart } from "./HistoryChart";
import { humidityFields, humiditySpec } from "./humidity";
import { IndoorToggle } from "./IndoorToggle";
import { PRESSURE_FIELDS, pressureSpec } from "./pressure";
import { RangeControls } from "./RangeControls";
import { RAIN_FIELDS, rainSpec } from "./rain";
import { type HistorySearch, resolveWindow } from "./range";
import { metaHasSun, SUN_FIELDS, sunSpec } from "./sun";
import { temperatureFields, temperatureSpec } from "./temperature";
import { WIND_FIELDS, windSpec } from "./wind";

type MetaDto = { first: string | null; measures: string[] };

/** The Historia view: the range controls and the charts of the chosen span. */
export function HistoryView({
    search,
    onSearch,
}: {
    search: HistorySearch;
    onSearch: (next: HistorySearch) => void;
}) {
    const now = new Date();
    const indoor = search.indoor === true;
    // Range changes keep the toggle, and the toggle keeps the range.
    const keepIndoor = (next: HistorySearch) =>
        onSearch({ ...next, indoor: indoor ? true : undefined });
    const meta = useQuery({
        queryKey: ["meta"],
        queryFn: () => apiGet<MetaDto>("/meta"),
    });
    const first = meta.data?.first ? Date.parse(meta.data.first) : null;
    const window = resolveWindow(search, now, first);
    const chart = {
        window,
        windowKnown: meta.isSuccess,
        metaFailed: meta.isError && search.range === "all",
        onMetaRetry: () => meta.refetch(),
    };
    return (
        <>
            <RangeControls
                search={search}
                window={window}
                now={now}
                onSearch={keepIndoor}
            />
            <IndoorToggle
                checked={indoor}
                onChange={(on) =>
                    onSearch({ ...search, indoor: on ? true : undefined })
                }
            />
            <HistoryChart
                {...chart}
                fields={temperatureFields(indoor)}
                toSpec={(dto) => temperatureSpec(dto, indoor)}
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
                fields={humidityFields(indoor)}
                toSpec={(dto) => humiditySpec(dto, indoor)}
            />
            <HistoryChart
                {...chart}
                fields={SUN_FIELDS}
                toSpec={sunSpec}
                absent={!metaHasSun(meta.data?.measures)}
                emptyTitle={strings.history.sun.noData}
            />
        </>
    );
}
