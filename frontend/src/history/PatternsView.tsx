import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Chart, type ChartState } from "../components/Chart";
import { SegmentedControl } from "../components/SegmentedControl";
import { strings } from "../strings";
import type { ChartContext } from "./HistoryCharts";
import { HourByDayChart } from "./HourByDayChart";
import {
    calendarSpec,
    type DailyDto,
    DEFAULT_PATTERN_MEASURE,
    dailyPath,
    dayAt,
    dayRange,
    NO_DAYS,
    PATTERN_MEASURES,
    type PatternMeasure,
} from "./patterns";

const s = strings.history.patterns;
const SEGMENTS = PATTERN_MEASURES.map((value) => ({
    value,
    label: s.measures[value],
}));

/** The Kuviot tab: a calendar of the range with one cell per day; a tap opens that day. */
export function PatternsView({
    chart,
    measure = DEFAULT_PATTERN_MEASURE,
    onMeasure,
    onDay,
}: {
    chart: ChartContext;
    measure: PatternMeasure | undefined;
    onMeasure: (measure: PatternMeasure) => void;
    onDay: (day: string) => void;
}) {
    const range = chart.window ? dayRange(chart.window) : null;
    const daily = useQuery({
        queryKey: ["daily", range],
        queryFn: () => apiGet<DailyDto[]>(range ? dailyPath(range) : ""),
        enabled: range !== null,
    });
    let state: ChartState = { status: "loading" };
    if (daily.isError || chart.metaFailed) {
        state = {
            status: "error",
            onRetry: () => {
                if (chart.metaFailed) chart.onMetaRetry();
                if (daily.isError) daily.refetch();
            },
        };
    } else if (range && daily.data) {
        state = {
            status: "ready",
            spec: calendarSpec(daily.data, range, measure),
        };
    } else if (chart.windowKnown && range === null) {
        state = { status: "ready", spec: calendarSpec([], NO_DAYS, measure) };
    }
    return (
        <>
            <SegmentedControl<PatternMeasure>
                label={s.measure}
                segments={SEGMENTS}
                value={measure}
                onChange={onMeasure}
            />
            <Chart
                state={state}
                height="tall"
                onSelect={(column, row) =>
                    range && onDay(dayAt(range, column, row))
                }
            />
            <p className="muted">{s.hint}</p>
            <HourByDayChart chart={chart} />
        </>
    );
}
