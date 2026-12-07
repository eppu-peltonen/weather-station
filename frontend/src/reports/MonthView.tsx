import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Button } from "../components/Button";
import { Chart } from "../components/Chart";
import { DataTable } from "../components/DataTable";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { StatTile } from "../components/StatTile";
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
    hasNoDays,
    indicatorRows,
    MONTH_SERIES_FIELDS,
    type MonthReportDto,
    monthReportPath,
    monthSteps,
    monthWindow,
    resolveMonth,
    summaryTiles,
} from "./month";
import type { ReportsSearch } from "./search";

const s = strings.reports.month;
/** The month's time charts share one crosshair. */
const CROSSHAIR_GROUP = "report-month";

const columnsOf = (labels: Record<string, string>) =>
    Object.entries(labels).map(([key, label]) => ({ key, label }));

const DAY_COLUMNS = columnsOf(s.dayColumns);
const YEAR_COLUMNS = columnsOf(s.yearColumns);
const INDICATOR_COLUMNS = columnsOf(s.indicatorColumns);

function MonthStepper({
    month,
    now,
    onSearch,
}: {
    month: string;
    now: Date;
    onSearch: (next: ReportsSearch) => void;
}) {
    const meta = useMeta();
    const { back, forward } = monthSteps(month, meta.data?.first ?? null, now);
    return (
        <div className="history-step">
            <Button
                aria-label={s.back}
                disabled={!back}
                onClick={() => back && onSearch(back)}
            >
                ←
            </Button>
            <span className="history-span">{monthTitle(month)}</span>
            <Button
                aria-label={s.forward}
                disabled={!forward}
                onClick={() => forward && onSearch(forward)}
            >
                →
            </Button>
        </div>
    );
}

/** The temperature band, rain bars, wind rose and daily table of the month. */
function MonthDays({ month, now }: { month: string; now: Date }) {
    const window = monthWindow(month);
    const path = seriesPath(window, MONTH_SERIES_FIELDS, "day");
    const series = useQuery({
        queryKey: ["report-series", path],
        queryFn: () => apiGet<HistorySeriesDto>(path),
    });
    // The month is its own window, so nothing waits for the station's meta data.
    const chart = {
        window,
        windowKnown: true,
        metaFailed: false,
        onMetaRetry: () => {},
    };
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

function Indicators({ report }: { report: MonthReportDto }) {
    return (
        <>
            <h3>{s.indicatorsTitle}</h3>
            <DataTable
                caption={s.indicatorsTitle}
                columns={INDICATOR_COLUMNS}
                rows={indicatorRows(report).map(({ key, label, value }) => ({
                    key,
                    cells: { indicator: label, value },
                }))}
            />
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
            <div className="report-tiles">
                {summaryTiles(report).map(({ key, label, value }) => (
                    <StatTile key={key} label={label} value={value} />
                ))}
            </div>
            {report.incomplete_days > 0 && (
                <p className="muted">
                    {s.incompleteDays(report.incomplete_days)}
                </p>
            )}
            {report.snow_caveat && <p role="note">{s.snowCaveat}</p>}
            <MonthDays month={month} now={now} />
            <Indicators report={report} />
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
    const month = resolveMonth(search, now);
    const { data, isError, refetch } = useQuery({
        queryKey: ["report-month", month],
        queryFn: () => apiGet<MonthReportDto>(monthReportPath(month)),
    });
    return (
        <>
            <h2>{s.title}</h2>
            <MonthStepper month={month} now={now} onSearch={onSearch} />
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
