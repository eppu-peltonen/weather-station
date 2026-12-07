import { Link } from "@tanstack/react-router";
import { DataTable } from "../components/DataTable";
import { formatNumber } from "../format";
import { daySearch } from "../history/range";
import { strings } from "../strings";
import { type RecordsDto, recordRows } from "./records";

const s = strings.reports.records;
const COLUMNS = [
    { key: "record", label: s.record },
    { key: "value", label: s.value },
    { key: "when", label: s.when },
];

/** The records of a scope; each date opens those days in Historia. */
export function RecordsTable({ dto }: { dto: RecordsDto }) {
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
