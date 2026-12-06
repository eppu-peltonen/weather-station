import { Button } from "./Button";

export const LoadingState = ({ label = "Ladataan…" }: { label?: string }) => (
    <output className="state">{label}</output>
);

export const EmptyState = ({
    title,
    hint,
}: {
    title: string;
    hint?: string;
}) => (
    <div className="state">
        <h3>{title}</h3>
        {hint && <p>{hint}</p>}
    </div>
);

export const ErrorState = ({
    title = "Jokin meni pieleen",
    hint,
    onRetry,
}: {
    title?: string;
    hint: string;
    onRetry?: () => void;
}) => (
    <div className="state state-error" role="alert">
        <h3>{title}</h3>
        <p>{hint}</p>
        {onRetry && <Button onClick={onRetry}>Yritä uudelleen</Button>}
    </div>
);
