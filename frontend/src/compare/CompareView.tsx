import { Chart } from "../components/Chart";
import { type DailyDto, dailyPath } from "../daily";
import { strings } from "../strings";
import {
    cumulativeRainSpec,
    rainYearsToFetch,
    type YearRainDto,
} from "./cumulativeRain";
import {
    type CompareSearch,
    chosenMonth,
    monthsToFetch,
    monthTemperatureSpec,
} from "./monthTemperature";
import { useYearChart } from "./useYearChart";

function CumulativeRainChart({ now }: { now: Date }) {
    const state = useYearChart<YearRainDto>(
        (firstRecord) =>
            rainYearsToFetch(firstRecord, now).map(({ year, path }) => ({
                year,
                queryKey: ["report-year", year],
                path,
            })),
        (years) =>
            cumulativeRainSpec(
                years.map(({ year, data }) => ({ year, report: data })),
                now,
            ),
    );
    return <Chart state={state} height="tall" />;
}

/**
 * The Vertailu view: a month chooser with that month's temperature year over year, and
 * the cumulative rain of whole years.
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
        </>
    );
}
