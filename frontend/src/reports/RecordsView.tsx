import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { SegmentedControl } from "../components/SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { useMeta } from "../meta";
import { strings } from "../strings";
import { RecordsTable } from "./RecordsTable";
import {
    hasNoRecords,
    type RecordsDto,
    type RecordsQuery,
    type RecordsSearch,
    recordsPath,
    resolveQuery,
    SCOPES,
    type Scope,
    yearOptions,
} from "./records";

const s = strings.reports.records;
const SEGMENTS = SCOPES.map((value) => ({ value, label: s.scopes[value] }));

function ScopeControls({
    query,
    now,
    onSearch,
}: {
    query: RecordsQuery;
    now: Date;
    onSearch: (next: RecordsSearch) => void;
}) {
    const meta = useMeta();
    return (
        <div className="records-scope">
            <SegmentedControl<Scope>
                label={s.scope}
                segments={SEGMENTS}
                value={query.scope}
                onChange={(scope) => onSearch(scope === "all" ? {} : { scope })}
            />
            {query.scope === "year" && (
                <label>
                    {s.scopes.year}{" "}
                    <select
                        value={query.year}
                        onChange={(e) =>
                            onSearch({
                                scope: "year",
                                year: Number(e.target.value),
                            })
                        }
                    >
                        {yearOptions(
                            meta.data?.first ?? null,
                            query.year,
                            now,
                        ).map((year) => (
                            <option key={year} value={year}>
                                {year}
                            </option>
                        ))}
                    </select>
                </label>
            )}
            {query.scope === "month" && (
                <label>
                    {s.scopes.month}{" "}
                    <select
                        value={query.month}
                        onChange={(e) =>
                            onSearch({
                                scope: "month",
                                month: Number(e.target.value),
                            })
                        }
                    >
                        {strings.reports.months.map((name, index) => (
                            <option key={name} value={index + 1}>
                                {name}
                            </option>
                        ))}
                    </select>
                </label>
            )}
        </div>
    );
}

/** The station records of all time, one year or one calendar month. The scope lives in the URL. */
export function RecordsView({
    search,
    onSearch,
}: {
    search: RecordsSearch;
    onSearch: (next: RecordsSearch) => void;
}) {
    const now = new Date();
    const query = resolveQuery(search, now);
    const { data, isError, refetch } = useQuery({
        queryKey: ["records", query],
        queryFn: () => apiGet<RecordsDto>(recordsPath(query)),
    });
    return (
        <>
            <h2>{s.title}</h2>
            <ScopeControls query={query} now={now} onSearch={onSearch} />
            {isError && !data ? (
                <ErrorState hint={s.loadError} onRetry={refetch} />
            ) : !data ? (
                <LoadingState />
            ) : hasNoRecords(data) ? (
                <EmptyState title={s.empty} hint={s.emptyHint} />
            ) : (
                <RecordsTable dto={data} />
            )}
        </>
    );
}
