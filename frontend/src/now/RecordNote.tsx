import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { type RecordsDto, recordsPath } from "../reports/records";
import type { CurrentDto } from "./current";
import { newRecordNote } from "./newRecord";

const ALL_TIME = { scope: "all" } as const;

/** Says so when today has set a station record; nothing otherwise, or while the records are not loaded. */
export function RecordNote({
    current,
    refreshMs,
}: {
    current: CurrentDto;
    refreshMs: number;
}) {
    const { data } = useQuery({
        queryKey: ["records", ALL_TIME],
        queryFn: () => apiGet<RecordsDto>(recordsPath(ALL_TIME)),
        refetchInterval: refreshMs,
    });
    const note = data ? newRecordNote(current, data, new Date()) : null;
    return note ? <p className="now-record">{note}</p> : null;
}
