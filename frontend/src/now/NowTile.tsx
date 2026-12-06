import { Chart, type ChartState } from "../components/Chart";
import { StatTile } from "../components/StatTile";
import type { Tile } from "./current";
import { RAW_BUCKET_MS } from "./series";
import { Compass } from "./WindCompass";

type SeriesStatus = {
    loading: boolean;
    error: boolean;
    onRetry: () => void;
};

const sparkState = (tile: Tile, series: SeriesStatus): ChartState | null => {
    if (tile.spark) {
        return {
            status: "ready",
            spec: {
                kind: "line",
                title: tile.spark.name,
                unit: tile.spark.unit,
                bucketMs: RAW_BUCKET_MS,
                series: [
                    {
                        name: tile.spark.name,
                        measure: tile.spark.measure,
                        points: tile.spark.points,
                    },
                ],
            },
        };
    }
    if (tile.key === "rainMonth") return null;
    if (series.error) return { status: "error", onRetry: series.onRetry };
    return series.loading ? { status: "loading" } : null;
};

/** One tile of the Nyt view: the value, its 24 h sparkline, today's extremes and the extras. */
export const NowTile = ({
    tile,
    loadingSeries,
    seriesError,
    onRetry,
}: {
    tile: Tile;
    loadingSeries: boolean;
    seriesError: boolean;
    onRetry: () => void;
}) => {
    const spark = sparkState(tile, {
        loading: loadingSeries,
        error: seriesError,
        onRetry,
    });
    return (
        <div>
            <StatTile label={tile.label} value={tile.value} />
            {tile.trend && <small className="now-note">{tile.trend}</small>}
            {spark && <Chart height="sparkline" state={spark} />}
            {tile.extremes && (
                <small className="now-note">{tile.extremes}</small>
            )}
            {tile.note && <small className="now-note">{tile.note}</small>}
            {tile.compass && <Compass compass={tile.compass} />}
        </div>
    );
};
