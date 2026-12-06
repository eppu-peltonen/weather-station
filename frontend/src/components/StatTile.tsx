export type StatStatus = "good" | "warning" | "danger";

export const StatTile = ({
    label,
    value,
    unit,
    status,
}: {
    label: string;
    value: string;
    unit?: string;
    status?: StatStatus;
}) => (
    <div className={`stat${status ? ` stat-${status}` : ""}`}>
        <span className="stat-label">{label}</span>
        <span className="stat-value">
            {value}
            {unit && <span className="stat-unit"> {unit}</span>}
        </span>
    </div>
);
