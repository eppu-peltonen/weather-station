import { useQuery } from "@tanstack/react-query";
import { ApiError, apiGet } from "../api";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { metaHasIndoor, useMeta } from "../meta";
import { strings } from "../strings";
import { buildNow, type CurrentDto, sparkFields } from "./current";
import { NowTile } from "./NowTile";
import { RecordNote } from "./RecordNote";
import { lastDayQuery, type SeriesDto } from "./series";

const REFRESH_MS = 60_000;

export function NowView() {
    const { data, error, refetch, dataUpdatedAt } = useQuery({
        queryKey: ["current"],
        queryFn: () => apiGet<CurrentDto>("/current"),
        refetchInterval: REFRESH_MS,
    });
    const meta = useMeta();
    const indoor = metaHasIndoor(meta.data?.measures);
    const series = useQuery({
        queryKey: ["series-24h", data?.date, indoor],
        queryFn: () =>
            apiGet<SeriesDto>(
                lastDayQuery(new Date(data?.date ?? 0), sparkFields(indoor)),
            ),
        enabled: !!data && meta.isSuccess,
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
    const model = buildNow(data, age, series.data ?? null, indoor);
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
            <RecordNote current={data} refreshMs={REFRESH_MS} />
            <div className="now-tiles">
                {model.tiles.map((t) => (
                    <NowTile
                        key={t.key}
                        tile={t}
                        loadingSeries={series.isPending}
                        seriesError={series.isError}
                        onRetry={() => series.refetch()}
                    />
                ))}
            </div>
        </>
    );
}
