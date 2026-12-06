import { QueryCache, QueryClient } from "@tanstack/react-query";
import { UnauthorizedError } from "./api";

/** A query client that calls `onUnauthorized` whenever a query gets a 401. */
export function createQueryClient(onUnauthorized: () => void): QueryClient {
    return new QueryClient({
        queryCache: new QueryCache({
            onError: (error) => {
                if (error instanceof UnauthorizedError) {
                    onUnauthorized();
                }
            },
        }),
    });
}
