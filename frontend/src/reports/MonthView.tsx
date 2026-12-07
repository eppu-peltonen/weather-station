import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Chart } from "../components/Chart";
import { DataTable } from "../components/DataTable";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { chartState } from "../history/chartState";
import { rainSpec } from "../history/rain";
import { seriesPath } from "../history/range";
import { EMPTY_SERIES, type HistorySeriesDto } from "../history/series";
import { temperatureSpec } from "../history/temperature";
import { WindRoseChart } from "../history/WindRoseChart";
import { useMeta } from "../meta";
import { strings } from "../strings";
import { monthTitle } from "./calendarMonth";
import {
    dailyRows,
    earlierRows,
    MONTH_SERIES_FIELDS,
    type MonthReportDto,
    monthIndicatorRows,
    monthReportPath,
    monthSteps,
    monthWindow,
    resolveMonth,
} from "./month";
import {
    columnsOf,
    IndicatorTable,
    PeriodStepper,
    PeriodSummary,
    periodChart,
} from "./PeriodParts";
import { hasNoDays } from "./period";
import type { ReportsSearch } from "./search";

const s = strings.reports.month;
/** The month's time charts share one crosshair. */
const CROSSHAIR_GROUP = "report-month";

const DAY_COLUMNS = columnsOf(s.dayColumns);
const YEAR_COLUMNS = columnsOf({
    year: s.year,
    ...strings.reports.period.columns,
});

/** The temperature band, rain bars, wind rose and daily table of the month. */
function MonthDays({ month, now }: { month: string; now: Date }) {
    const window = monthWindow(month);
    const path = seriesPath(window, MONTH_SERIES_FIELDS, "day");
    const series = useQuery({
        queryKey: ["report-series", path],
        queryFn: () => apiGet<HistorySeriesDto>(path),
    });
    const chart = periodChart(window);
    return (
        <>
            <Chart
                state={chartState(chart, series, EMPTY_SERIES, (dto) =>
                    temperatureSpec(dto),
                )}
                height="tall"
                group={CROSSHAIR_GROUP}
            />
            <Chart
                state={chartState(chart, series, EMPTY_SERIES, rainSpec)}
                height="tall"
                group={CROSSHAIR_GROUP}
            />
            <WindRoseChart chart={chart} />
            {series.data && (
                <>
                    <h3>{s.daily}</h3>
                    <DataTable
                        caption={s.daily}
                        columns={DAY_COLUMNS}
                        rows={dailyRows(series.data, month, now).map(
                            ({ key, ...cells }) => ({ key, cells }),
                        )}
                    />
                </>
            )}
        </>
    );
}

function EarlierYears({ report }: { report: MonthReportDto }) {
    const rows = earlierRows(report);
    return (
        <>
            <h3>{s.earlier}</h3>
            {rows.length === 0 ? (
                <p className="muted">{s.noEarlier}</p>
            ) : (
                <DataTable
                    caption={s.earlier}
                    columns={YEAR_COLUMNS}
                    rows={rows.map(({ key, ...cells }) => ({ key, cells }))}
                />
            )}
        </>
    );
}

function MonthReport({
    report,
    month,
    now,
}: {
    report: MonthReportDto;
    month: string;
    now: Date;
}) {
    if (hasNoDays(report)) {
        return (
            <>
                <EmptyState title={s.empty} hint={s.emptyHint} />
                <EarlierYears report={report} />
            </>
        );
    }
    return (
        <>
            <PeriodSummary report={report} snowCaveat={s.snowCaveat} />
            <MonthDays month={month} now={now} />
            <IndicatorTable rows={monthIndicatorRows(report)} />
            <EarlierYears report={report} />
        </>
    );
}

/** One month on one page. The month lives in the URL. */
export function MonthView({
    search,
    onSearch,
}: {
    search: ReportsSearch;
    onSearch: (next: ReportsSearch) => void;
}) {
    const now = new Date();
    const meta = useMeta();
    const month = resolveMonth(search, now);
    const { data, isError, refetch } = useQuery({
        queryKey: ["report-month", month],
        queryFn: () => apiGet<MonthReportDto>(monthReportPath(month)),
    });
    return (
        <>
            <h2>{s.title}</h2>
            <PeriodStepper
                title={monthTitle(month)}
                labels={s}
                steps={monthSteps(month, meta.data?.first ?? null, now)}
                onSearch={onSearch}
            />
            {isError && !data ? (
                <ErrorState hint={s.loadError} onRetry={refetch} />
            ) : !data ? (
                <LoadingState />
            ) : (
                <MonthReport report={data} month={month} now={now} />
            )}
        </>
    );
}
