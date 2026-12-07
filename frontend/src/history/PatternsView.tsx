import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Chart } from "../components/Chart";
import { SegmentedControl } from "../components/SegmentedControl";
import { type DailyDto, dailyPath } from "../daily";
import { strings } from "../strings";
import { chartState } from "./chartState";
import type { ChartContext } from "./HistoryCharts";
import { HourByDayChart } from "./HourByDayChart";
import {
    calendarSpec,
    DEFAULT_PATTERN_MEASURE,
    dayAt,
    dayRange,
    NO_DAYS,
    PATTERN_MEASURES,
    type PatternMeasure,
} from "./patterns";
import { WindRoseChart } from "./WindRoseChart";

const s = strings.history.patterns;
const SEGMENTS = PATTERN_MEASURES.map((value) => ({
    value,
    label: s.measures[value],
}));

/**
 * The Kuviot tab: the range's wind rose, a calendar with one cell per day, where a tap opens
 * that day, and the hour-by-day map.
 */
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
    const state = chartState(chart, daily, [], (days) =>
        calendarSpec(days, range ?? NO_DAYS, measure),
    );
    return (
        <>
            <WindRoseChart chart={chart} />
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
