import type { ReactNode } from "react";

export type Column = { key: string; label: string };
export type Row = { key: string; cells: Readonly<Record<string, ReactNode>> };

/** Columns and rows carry keys, so React keys never come from positions. */
export const DataTable = ({
    caption,
    columns,
    rows,
}: {
    caption: string;
    columns: readonly Column[];
    rows: readonly Row[];
}) => (
    // A scrollable region must be focusable to be reachable by keyboard.
    // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard scrolling
    <section className="table-wrap" tabIndex={0} aria-label={caption}>
        <table className="table">
            <caption className="visually-hidden">{caption}</caption>
            <thead>
                <tr>
                    {columns.map((c) => (
                        <th key={c.key} scope="col">
                            {c.label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.key}>
                        {columns.map((c) => (
                            <td key={c.key}>{row.cells[c.key]}</td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    </section>
);
