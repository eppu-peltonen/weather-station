// The one reader of /api/meta: what history the station holds.
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "./api";

type MetaDto = { first: string | null; measures: string[] };

export const useMeta = () =>
    useQuery({
        queryKey: ["meta"],
        queryFn: () => apiGet<MetaDto>("/meta"),
    });
