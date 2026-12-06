import { lazy, type ReactNode, Suspense } from "react";
import { hasData, summarize } from "../chart/summary";
import { type ChartHeight, type ChartSpec, chartHeights } from "../chart/types";
import { strings } from "../strings";
import { EmptyState, ErrorState, LoadingState } from "./States";

// The charting library is a separate download, fetched when a chart is first drawn.
const EChart = lazy(() => import("../chart/EChart"));

export type ChartState =
    | { status: "loading" }
    | { status: "error"; onRetry?: () => void }
    | { status: "ready"; spec: ChartSpec };

const Placeholder = ({
    height,
    children,
}: {
    height: ChartHeight;
    children: ReactNode;
}) => <div style={{ minHeight: chartHeights[height] }}>{children}</div>;

const Message = ({
    state,
    emptyTitle,
}: {
    state: ChartState;
    emptyTitle?: string;
}) => {
    if (state.status === "loading") return <LoadingState />;
    if (state.status === "error") {
        return (
            <ErrorState
                hint={strings.chart.errorHint}
                onRetry={state.onRetry}
            />
        );
    }
    return (
        <EmptyState
            title={emptyTitle ?? strings.chart.emptyTitle}
            hint={strings.chart.emptyHint}
        />
    );
};

/** A chart that draws its own loading, empty and error states, and a text summary for screen readers. */
export const Chart = ({
    state,
    height = "standard",
    group,
    emptyTitle,
    onSelect,
}: {
    state: ChartState;
    height?: ChartHeight;
    /** Charts of one group share their crosshair and tooltip along the time axis. */
    group?: string;
    /** Replaces the generic "no observations" title when a chart has nothing to draw. */
    emptyTitle?: string;
    /** Called with the column and row of the heat map cell that was tapped. */
    onSelect?: (column: number, row: number) => void;
}) => {
    if (state.status !== "ready" || !hasData(state.spec)) {
        return (
            <Placeholder height={height}>
                <Message state={state} emptyTitle={emptyTitle} />
            </Placeholder>
        );
    }
    return (
        <figure className="chart">
            <Suspense
                fallback={
                    <Placeholder height={height}>
                        <LoadingState />
                    </Placeholder>
                }
            >
                <EChart
                    spec={state.spec}
                    height={height}
                    group={group}
                    onSelect={onSelect}
                />
            </Suspense>
            <figcaption className="visually-hidden">
                {summarize(state.spec)}
            </figcaption>
        </figure>
    );
};
