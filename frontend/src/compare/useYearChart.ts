// The loading of a year-over-year chart: one request per year since the first record.
import {
    type QueryKey,
    type UseQueryResult,
    useQueries,
} from "@tanstack/react-query";
import { apiGet } from "../api";
import type { ChartSpec } from "../chart/types";
import type { ChartState } from "../components/Chart";
import { useMeta } from "../meta";

export type YearRequest = { year: number; queryKey: QueryKey; path: string };

/** The chart is ready when every year has arrived; a retry asks only for what failed. */
export function useYearChart<T>(
    requestsFor: (firstRecord: string | null) => readonly YearRequest[],
    specOf: (years: readonly { year: number; data: T }[]) => ChartSpec,
): ChartState {
    const meta = useMeta();
    const wanted = requestsFor(meta.data?.first ?? null);
    const years = useQueries({
        queries: wanted.map(({ queryKey, path }) => ({
            queryKey,
            queryFn: () => apiGet<T>(path),
        })),
        combine: (results: UseQueryResult<T>[]) => ({
            data: results.every((r) => r.data !== undefined)
                ? results.map((r, i) => ({
                      year: wanted[i].year,
                      data: r.data as T,
                  }))
                : undefined,
            isError: results.some((r) => r.isError),
            retry: () => {
                for (const r of results) if (r.isError) r.refetch();
            },
        }),
    });
    if (meta.isError || years.isError) {
        return {
            status: "error",
            onRetry: () => {
                if (meta.isError) meta.refetch();
                years.retry();
            },
        };
    }
    return meta.isSuccess && years.data
        ? { status: "ready", spec: specOf(years.data) }
        : { status: "loading" };
}
