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

/** Puts dates and times in the station's zone; await it before showing any. */
export async function loadStationZone(queryClient: QueryClient): Promise<void> {
    const meta = await queryClient.ensureQueryData(metaQuery);
    setStationZone(meta.time_zone);
}
