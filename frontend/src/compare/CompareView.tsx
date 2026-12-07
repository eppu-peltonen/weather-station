import { type UseQueryResult, useQueries } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Chart, type ChartState } from "../components/Chart";
import { type DailyDto, dailyPath } from "../daily";
import { useMeta } from "../meta";
import { strings } from "../strings";
import {
    type CompareSearch,
    chosenMonth,
    monthsToFetch,
    monthTemperatureSpec,
    type YearDays,
} from "./monthTemperature";

/** The Vertailu view: a month chooser and that month's temperature year over year. */
export function CompareView({
    search,
    onSearch,
}: {
    search: CompareSearch;
    onSearch: (next: CompareSearch) => void;
}) {
    const now = new Date();
    const month = chosenMonth(search, now);
    const meta = useMeta();
    const wanted = monthsToFetch(month, meta.data?.first ?? null, now);
    const years = useQueries({
        queries: wanted.map(({ range }) => ({
            queryKey: ["daily", range],
            queryFn: () => apiGet<DailyDto[]>(dailyPath(range)),
        })),
        combine: (results: UseQueryResult<DailyDto[]>[]) => ({
            data: results.every((r) => r.data !== undefined)
                ? results.map(
                      (r, i): YearDays => ({
                          year: wanted[i].year,
                          days: r.data ?? [],
                      }),
                  )
                : undefined,
            isError: results.some((r) => r.isError),
            retry: () => {
                for (const r of results) if (r.isError) r.refetch();
            },
        }),
    });
    const state: ChartState =
        meta.isError || years.isError
            ? {
                  status: "error",
                  onRetry: () => {
                      if (meta.isError) meta.refetch();
                      years.retry();
                  },
              }
            : meta.isSuccess && years.data
              ? {
                    status: "ready",
                    spec: monthTemperatureSpec(years.data, month, now),
                }
              : { status: "loading" };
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
                    {strings.compare.months.map((name, i) => (
                        <option key={name} value={i + 1}>
                            {name}
                        </option>
                    ))}
                </select>
            </label>
            <Chart state={state} height="tall" />
        </>
    );
}
