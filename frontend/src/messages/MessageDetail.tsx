import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { apiGet } from "../api";
import { Button } from "../components/Button";
import { DataTable } from "../components/DataTable";
import { ErrorState, LoadingState } from "../components/States";
import { strings } from "../strings";
import { formatStamp, type MessageDetailDto, prettyMessage } from "./messages";

const COLUMNS = [
    { key: "time", label: strings.messages.time },
    { key: "level", label: strings.messages.level },
    { key: "text", label: strings.messages.text },
];

function Detail({ detail }: { detail: MessageDetailDto }) {
    const body = prettyMessage(detail.message);
    return (
        <>
            <h4>{strings.messages.body}</h4>
            {body ? (
                <pre className="message-body">{body}</pre>
            ) : (
                <p>{strings.messages.noBody}</p>
            )}
            <h4>{strings.messages.errorsTitle(detail.errors.length)}</h4>
            {detail.errors.length === 0 ? (
                <p>{strings.messages.noErrors}</p>
            ) : (
                <DataTable
                    caption={strings.messages.errorsTitle(detail.errors.length)}
                    columns={COLUMNS}
                    rows={detail.errors.map((e) => ({
                        key: String(e.id),
                        cells: {
                            time: formatStamp(e.created_at),
                            level: e.level,
                            text: e.log_message,
                        },
                    }))}
                />
            )}
        </>
    );
}

/** One message with its raw body and integration errors, in a modal dialog. */
export function MessageDetail({
    id,
    stamp,
    onClose,
}: {
    id: number;
    stamp: string;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const { data, isError, refetch } = useQuery({
        queryKey: ["message", id],
        queryFn: () => apiGet<MessageDetailDto>(`/messages/${id}`),
    });
    useEffect(() => {
        dialog.current?.showModal();
    }, []);
    return (
        <dialog
            ref={dialog}
            className="message-dialog"
            onClose={onClose}
            aria-label={strings.messages.detailTitle(stamp)}
        >
            <div className="message-dialog-head">
                <h3>{strings.messages.detailTitle(stamp)}</h3>
                <Button onClick={() => dialog.current?.close()}>
                    {strings.messages.close}
                </Button>
            </div>
            {data ? (
                <Detail detail={data} />
            ) : isError ? (
                <ErrorState
                    hint={strings.messages.detailError}
                    onRetry={refetch}
                />
            ) : (
                <LoadingState />
            )}
        </dialog>
    );
}
