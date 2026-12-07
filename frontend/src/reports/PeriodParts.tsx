// The pieces a month's and a year's report page share.
import { Button } from "../components/Button";
import { DataTable } from "../components/DataTable";
import { StatTile } from "../components/StatTile";
import type { Window } from "../history/range";
import { strings } from "../strings";
import { type Item, type PeriodReportDto, summaryTiles } from "./period";
import type { ReportsSearch } from "./search";

const s = strings.reports.period;

export const columnsOf = (labels: Record<string, string>) =>
    Object.entries(labels).map(([key, label]) => ({ key, label }));

const INDICATOR_COLUMNS = columnsOf(s.indicatorColumns);

/** A report period is its own window, so nothing waits for the station's meta data. */
export const periodChart = (window: Window) => ({
    window,
    windowKnown: true,
    metaFailed: false,
    onMetaRetry: () => {},
});

/** The arrows around the period's name; a null step has nowhere to go. */
export function PeriodStepper({
    title,
    labels,
    steps,
    onSearch,
}: {
    title: string;
    labels: { back: string; forward: string };
    steps: { back: ReportsSearch | null; forward: ReportsSearch | null };
    onSearch: (next: ReportsSearch) => void;
}) {
    const { back, forward } = steps;
    return (
        <div className="history-step">
            <Button
                aria-label={labels.back}
                disabled={!back}
                onClick={() => back && onSearch(back)}
            >
                ←
            </Button>
            <span className="history-span">{title}</span>
            <Button
                aria-label={labels.forward}
                disabled={!forward}
                onClick={() => forward && onSearch(forward)}
            >
                →
            </Button>
        </div>
    );
}

/** The period's tiles, and what to know when reading them. */
export function PeriodSummary({
    report,
    snowCaveat,
}: {
    report: PeriodReportDto;
    snowCaveat: string;
}) {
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
            {report.snow_caveat && <p role="note">{snowCaveat}</p>}
        </>
    );
}

export function IndicatorTable({ rows }: { rows: readonly Item[] }) {
    return (
        <>
            <h3>{s.indicatorsTitle}</h3>
            <DataTable
                caption={s.indicatorsTitle}
                columns={INDICATOR_COLUMNS}
                rows={rows.map(({ key, label, value }) => ({
                    key,
                    cells: { indicator: label, value },
                }))}
            />
        </>
    );
}
