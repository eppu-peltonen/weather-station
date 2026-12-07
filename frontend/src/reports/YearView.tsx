import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { apiGet } from "../api";
import { Chart } from "../components/Chart";
import { DataTable } from "../components/DataTable";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { type DailyDto, dailyPath, dayRange } from "../daily";
import { chartState } from "../history/chartState";
import { calendarSpec, dayAt } from "../history/patterns";
import { daySearch } from "../history/range";
import { useMeta } from "../meta";
import { strings } from "../strings";
import {
    columnsOf,
    IndicatorTable,
    PeriodStepper,
    PeriodSummary,
    periodChart,
} from "./PeriodParts";
import { hasNoDays, indicatorRows } from "./period";
import { RecordsTable } from "./RecordsTable";
import type { ReportsSearch } from "./search";
import {
    monthRows,
    resolveYear,
    type YearReportDto,
    yearRainSpec,
    yearReportPath,
    yearSteps,
    yearWindow,
} from "./year";

const s = strings.reports.year;
const MONTH_COLUMNS = columnsOf({
    month: s.month,
    ...strings.reports.period.columns,
});

/** The year's mean temperature, one cell per day; a tap opens that day in Historia. */
function YearCalendar({ year }: { year: number }) {
    const navigate = useNavigate();
    const window = yearWindow(year);
    const range = dayRange(window);
    const daily = useQuery({
        queryKey: ["daily", range],
        queryFn: () => apiGet<DailyDto[]>(dailyPath(range)),
    });
    return (
        <>
            <Chart
                state={chartState(periodChart(window), daily, [], (days) =>
                    calendarSpec(days, range, "temperature"),
                )}
                height="tall"
                onSelect={(column, row) =>
                    navigate({
                        to: "/historia",
                        search: daySearch(dayAt(range, column, row)),
                    })
                }
            />
            <p className="muted">{strings.history.patterns.hint}</p>
        </>
    );
}

function YearReport({ report, year }: { report: YearReportDto; year: number }) {
    if (hasNoDays(report)) {
        return <EmptyState title={s.empty} hint={s.emptyHint} />;
    }
    return (
        <>
            <PeriodSummary report={report} snowCaveat={s.snowCaveat} />
            <h3>{s.months}</h3>
            <DataTable
                caption={s.months}
                columns={MONTH_COLUMNS}
                rows={monthRows(report).map(({ key, ...cells }) => ({
                    key,
                    cells,
                }))}
            />
            <YearCalendar year={year} />
            <Chart
                state={{ status: "ready", spec: yearRainSpec(report) }}
                height="tall"
            />
            <IndicatorTable rows={indicatorRows(report)} />
            <h3>{s.records}</h3>
            <RecordsTable dto={report.records} />
        </>
    );
}

/** One year on one page. The year lives in the URL. */
export function YearView({
    search,
    onSearch,
}: {
    search: ReportsSearch;
    onSearch: (next: ReportsSearch) => void;
}) {
    const now = new Date();
    const meta = useMeta();
    const year = resolveYear(search, now);
    const { data, isError, refetch } = useQuery({
        queryKey: ["report-year", year],
        queryFn: () => apiGet<YearReportDto>(yearReportPath(year)),
    });
    return (
        <>
            <h2>{s.title}</h2>
            <PeriodStepper
                title={String(year)}
                labels={s}
                steps={yearSteps(year, meta.data?.first ?? null, now)}
                onSearch={onSearch}
            />
            {isError && !data ? (
                <ErrorState hint={s.loadError} onRetry={refetch} />
            ) : !data ? (
                <LoadingState />
            ) : (
                <YearReport report={data} year={year} />
            )}
        </>
    );
}
