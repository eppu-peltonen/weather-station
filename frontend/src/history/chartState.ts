// What a history chart shows while its request and the range it depends on settle.
import type { ChartSpec } from "../chart/types";
import type { ChartState } from "../components/Chart";
import type { ChartContext } from "./HistoryCharts";

/** The parts of a query result the state depends on. */
type Request<T> = {
    data: T | undefined;
    isError: boolean;
    refetch: () => unknown;
};

/**
 * `toSpec` is called with the response, or with `empty` when the range is settled and
 * there is none: a station without records.
 */
export function chartState<T>(
    chart: ChartContext,
    request: Request<T>,
    empty: T,
    toSpec: (data: T) => ChartSpec,
): ChartState {
    if (request.isError || chart.metaFailed) {
        return {
            status: "error",
            onRetry: () => {
                if (chart.metaFailed) chart.onMetaRetry();
                if (request.isError) request.refetch();
            },
        };
    }
    if (request.data !== undefined) {
        return { status: "ready", spec: toSpec(request.data) };
    }
    if (chart.windowKnown && chart.window === null) {
        return { status: "ready", spec: toSpec(empty) };
    }
    return { status: "loading" };
}
