import { Chart } from "../components/Chart";
import { type DailyDto, dailyPath } from "../daily";
import { strings } from "../strings";
import { cumulativeRainSpec, type YearRainDto } from "./cumulativeRain";
import { monthGridSpec, type YearMonthsDto } from "./monthGrid";
import {
    type CompareSearch,
    chosenMonth,
    monthsToFetch,
    monthTemperatureSpec,
} from "./monthTemperature";
import { useYearChart } from "./useYearChart";
import { yearReportsToFetch } from "./yearLines";

function CumulativeRainChart({ now }: { now: Date }) {
    const state = useYearChart<YearRainDto>(
        (firstRecord) => yearReportsToFetch(firstRecord, now),
        (years) =>
            cumulativeRainSpec(
                years.map(({ year, data }) => ({ year, report: data })),
                now,
            ),
    );
    return <Chart state={state} height="tall" />;
}

function MonthGrid({
    measure,
    now,
}: {
    measure: "temperature" | "rain";
    now: Date;
}) {
    const state = useYearChart<YearMonthsDto>(
        (firstRecord) => yearReportsToFetch(firstRecord, now),
        (years) =>
            monthGridSpec(
                years.map(({ year, data }) => ({ year, report: data })),
                measure,
            ),
    );
    return <Chart state={state} height="tall" />;
}

/**
 * The Vertailu view: a month chooser with that month's temperature year over year, the
 * cumulative rain of whole years, and every month of every year as two grids.
 */
export function CompareView({
    search,
    onSearch,
}: {
    search: CompareSearch;
    onSearch: (next: CompareSearch) => void;
}) {
    const now = new Date();
    const month = chosenMonth(search, now);
    const state = useYearChart<DailyDto[]>(
        (firstRecord) =>
            monthsToFetch(month, firstRecord, now).map(({ year, range }) => ({
                year,
                queryKey: ["daily", range],
                path: dailyPath(range),
            })),
        (years) =>
            monthTemperatureSpec(
                years.map(({ year, data }) => ({ year, days: data })),
                month,
                now,
            ),
    );
    return (
        <>
            <label className="compare-month">
                {strings.compare.month}
                <select
                    value={month}
                    onChange={(e) =>
                        onSearch({ month: Number(e.target.value) })
                    }
                >
                    {strings.reports.months.map((name, i) => (
                        <option key={name} value={i + 1}>
                            {name}
                        </option>
                    ))}
                </select>
            </label>
            <Chart state={state} height="tall" />
            <CumulativeRainChart now={now} />
            <MonthGrid measure="temperature" now={now} />
            <MonthGrid measure="rain" now={now} />
        </>
    );
}
