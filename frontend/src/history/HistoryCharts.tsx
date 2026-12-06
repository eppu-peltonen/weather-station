import { strings } from "../strings";
import { HistoryChart } from "./HistoryChart";
import { humidityFields, humiditySpec } from "./humidity";
import { PRESSURE_FIELDS, pressureSpec } from "./pressure";
import { RAIN_FIELDS, rainSpec } from "./rain";
import type { Window } from "./range";
import { metaHasSun, SUN_FIELDS, sunSpec } from "./sun";
import { temperatureFields, temperatureSpec } from "./temperature";
import { WIND_FIELDS, windSpec } from "./wind";

export type ChartContext = {
    window: Window | null;
    windowKnown: boolean;
    metaFailed: boolean;
    onMetaRetry: () => void;
};

/** The time series charts of the Historia tab. */
export const HistoryCharts = ({
    chart,
    indoor,
    measures,
}: {
    chart: ChartContext;
    indoor: boolean;
    measures: string[] | undefined;
}) => (
    <>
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
            absent={!metaHasSun(measures)}
            emptyTitle={strings.history.sun.noData}
        />
    </>
);
