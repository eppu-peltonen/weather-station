// What history the station holds, as /api/meta answers.
import {
    type QueryClient,
    queryOptions,
    useQuery,
} from "@tanstack/react-query";
import { apiGet } from "./api";
import { setStationZone } from "./format";

type MetaDto = {
    first: string | null;
    measures: string[];
    time_zone: string;
};

const metaQuery = queryOptions({
    queryKey: ["meta"],
    queryFn: () => apiGet<MetaDto>("/meta"),
});

export const useMeta = () => useQuery(metaQuery);

/**
 * Whether /api/meta lists the indoor readings, which it does only to a signed-in user.
 * Unknown meta counts as no: /api/series refuses the indoor fields to a visitor.
 */
export const metaHasIndoor = (measures: readonly string[] | undefined) =>
    measures?.includes("temp_in_c") ?? false;

/** Puts dates and times in the station's zone; await it before showing any. */
export async function loadStationZone(queryClient: QueryClient): Promise<void> {
    const meta = await queryClient.ensureQueryData(metaQuery);
    setStationZone(meta.time_zone);
}
