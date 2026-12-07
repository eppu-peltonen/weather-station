import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { apiGet } from "../api";
import { Button } from "../components/Button";
import { DataTable } from "../components/DataTable";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { strings } from "../strings";
import { MessageDetail } from "./MessageDetail";
import {
    formatStamp,
    type MessageDto,
    type MessagesQuery,
    type MessagesSearch,
    messagesPath,
    type PageDto,
    resolveQuery,
} from "./messages";

const COLUMNS = [
    { key: "time", label: strings.messages.time },
    { key: "errors", label: strings.messages.errors },
    { key: "open", label: strings.messages.open },
];

function Filter({
    query,
    defaults,
    onSearch,
}: {
    query: MessagesQuery;
    defaults: MessagesQuery;
    onSearch: (s: MessagesSearch) => void;
}) {
    const [from, setFrom] = useState(query.from);
    const [to, setTo] = useState(query.to);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        onSearch({ from, to });
    };
    const clear = () => {
        setFrom(defaults.from);
        setTo(defaults.to);
        onSearch({});
    };
    return (
        <form className="message-filter" onSubmit={submit}>
            <label>
                {strings.messages.from}
                <input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                />
            </label>
            <label>
                {strings.messages.to}
                <input
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                />
            </label>
            <button type="submit" className="btn btn-primary">
                {strings.messages.search}
            </button>
            <Button onClick={clear}>{strings.messages.clear}</Button>
        </form>
    );
}

function Pager({
    page,
    totalPages,
    total,
    onPage,
}: {
    page: number;
    totalPages: number;
    total: number;
    onPage: (page: number) => void;
}) {
    return (
        <div className="message-pager">
            <span>{strings.messages.summary(total, page, totalPages)}</span>
            <Button disabled={page <= 1} onClick={() => onPage(page - 1)}>
                {strings.messages.previous}
            </Button>
            <Button
                disabled={page >= totalPages}
                onClick={() => onPage(page + 1)}
            >
                {strings.messages.next}
            </Button>
        </div>
    );
}

/** The Sanomat page: inbound messages, filtered by date and paged. State lives in the URL. */
export function MessagesView({
    search,
    onSearch,
}: {
    search: MessagesSearch;
    onSearch: (s: MessagesSearch) => void;
}) {
    const [now] = useState(() => new Date());
    const query = resolveQuery(search, now);
    const defaults = resolveQuery({}, now);
    const [selected, setSelected] = useState<MessageDto | null>(null);
    const { data, isError, refetch } = useQuery({
        queryKey: ["messages", query],
        queryFn: () => apiGet<PageDto<MessageDto>>(messagesPath(query)),
    });
    return (
        <>
            <Filter
                key={`${query.from}/${query.to}`}
                query={query}
                defaults={defaults}
                onSearch={onSearch}
            />
            {isError && !data ? (
                <ErrorState
                    hint={strings.messages.loadError}
                    onRetry={refetch}
                />
            ) : !data ? (
                <LoadingState />
            ) : data.data.length === 0 ? (
                <EmptyState
                    title={strings.messages.empty}
                    hint={strings.messages.emptyHint}
                />
            ) : (
                <>
                    <DataTable
                        caption={strings.messages.tableCaption}
                        columns={COLUMNS}
                        rows={data.data.map((m) => ({
                            key: String(m.id),
                            cells: {
                                time: formatStamp(m.created_at),
                                errors: (
                                    <span
                                        className={
                                            m.error_count > 0
                                                ? "message-errors"
                                                : undefined
                                        }
                                    >
                                        {m.error_count}
                                    </span>
                                ),
                                open: (
                                    <Button onClick={() => setSelected(m)}>
                                        {strings.messages.open}
                                    </Button>
                                ),
                            },
                        }))}
                    />
                    <Pager
                        page={data.page}
                        totalPages={data.totalPages}
                        total={data.total}
                        onPage={(page) => onSearch({ ...search, page })}
                    />
                </>
            )}
            {selected && (
                <MessageDetail
                    id={selected.id}
                    stamp={formatStamp(selected.created_at)}
                    onClose={() => setSelected(null)}
                />
            )}
        </>
    );
}
