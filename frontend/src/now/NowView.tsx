import { useQuery } from "@tanstack/react-query";
import { ApiError, apiGet } from "../api";
import { StatTile } from "../components/StatTile";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { strings } from "../strings";
import { buildNow, type CurrentDto } from "./current";

const REFRESH_MS = 60_000;

export function NowView() {
    const { data, error, refetch, dataUpdatedAt } = useQuery({
        queryKey: ["current"],
        queryFn: () => apiGet<CurrentDto>("/current"),
        refetchInterval: REFRESH_MS,
    });
    if (error instanceof ApiError && error.status === 404) {
        return (
            <EmptyState
                title={strings.views.nowEmpty}
                hint={strings.views.nowHint}
            />
        );
    }
    if (error && !data) {
        return <ErrorState hint={strings.now.errorHint} onRetry={refetch} />;
    }
    if (!data) return <LoadingState />;
    const age = data.age_seconds + (Date.now() - dataUpdatedAt) / 1000;
    const model = buildNow(data, age);
    return (
        <>
            <div className="now-hero">
                <span className="now-hero-value">{model.temperature}</span>
                <span className="now-hero-sub">{model.feelsLike}</span>
            </div>
            <p
                className={`now-freshness${model.freshness.stale ? " now-stale" : ""}`}
                role={model.freshness.stale ? "alert" : undefined}
            >
                {model.freshness.text}
            </p>
            <div className="now-tiles">
                {model.tiles.map((t) => (
                    <div key={t.key}>
                        <StatTile label={t.label} value={t.value} />
                        {t.note && <small className="now-note">{t.note}</small>}
                    </div>
                ))}
            </div>
        </>
    );
}
