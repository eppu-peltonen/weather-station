import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Chart } from "../components/Chart";
import { chartState } from "./chartState";
import type { ChartContext } from "./HistoryCharts";
import {
    calmText,
    EMPTY_WINDROSE,
    type WindroseDto,
    windRoseSpec,
    windrosePath,
} from "./windRose";

/** Wind rose P1: where the range's wind blew from and how hard, with the calm share. */
export function WindRoseChart({ chart }: { chart: ChartContext }) {
    const path = chart.window ? windrosePath(chart.window) : null;
    const rose = useQuery({
        queryKey: ["windrose", path],
        queryFn: () => apiGet<WindroseDto>(path ?? ""),
        enabled: path !== null,
    });
    const state = chartState(chart, rose, EMPTY_WINDROSE, windRoseSpec);
    const calm =
        state.status === "ready" && rose.data ? calmText(rose.data) : null;
    return (
        <>
            <Chart state={state} height="tall" />
            {calm && <p className="muted">{calm}</p>}
        </>
    );
}
