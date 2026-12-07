import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { apiGet } from "../api";
import { DataTable } from "../components/DataTable";
import { SegmentedControl } from "../components/SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { formatNumber } from "../format";
import { daySearch } from "../history/range";
import { useMeta } from "../meta";
import { strings } from "../strings";
import {
    hasNoRecords,
    type RecordsDto,
    type RecordsQuery,
    type RecordsSearch,
    recordRows,
    recordsPath,
    resolveQuery,
    SCOPES,
    type Scope,
    yearOptions,
} from "./records";

const s = strings.reports.records;
const SEGMENTS = SCOPES.map((value) => ({ value, label: s.scopes[value] }));
const COLUMNS = [
    { key: "record", label: s.record },
    { key: "value", label: s.value },
    { key: "when", label: s.when },
];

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

function RecordsTable({ dto }: { dto: RecordsDto }) {
    return (
        <DataTable
            caption={s.title}
            columns={COLUMNS}
            rows={recordRows(dto).map(({ key, label, value, when }) => ({
                key,
                cells: {
                    record: label,
                    value,
                    when: when ? (
                        <Link
                            to="/historia"
                            search={daySearch(when.from, when.to)}
                        >
                            {when.text}
                        </Link>
                    ) : (
                        formatNumber(null)
                    ),
                },
            }))}
        />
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
