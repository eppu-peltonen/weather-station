import { Chart, type ChartState } from "../components/Chart";
import { StatTile } from "../components/StatTile";
import type { Tile } from "./current";
import { RAW_BUCKET_MS } from "./series";
import { Compass } from "./WindCompass";

const sparkState = (tile: Tile, loading: boolean): ChartState | null => {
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
    return loading ? { status: "loading" } : null;
};

/** One tile of the Nyt view: the value, its 24 h sparkline, today's extremes and the extras. */
export const NowTile = ({
    tile,
    loadingSeries,
}: {
    tile: Tile;
    loadingSeries: boolean;
}) => {
    const spark = sparkState(tile, loadingSeries);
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
