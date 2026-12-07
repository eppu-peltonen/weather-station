import { queryOptions } from "@tanstack/react-query";
import { apiGet, apiPost, UnauthorizedError } from "./api";

export type Me = { username: string };

type LoginRequest = { username: string; password: string };

/** Query key of the session; the route guard, the menu and login share it. */
export const meQueryKey = ["me"] as const;

export function login(username: string, password: string): Promise<Me> {
    const body: LoginRequest = { username, password };
    return apiPost<Me>("/auth/login", body);
}

/** Ends the session. A 401 means it is already gone, which is the goal. */
export async function logout(): Promise<void> {
    try {
        await apiPost<unknown>("/auth/logout", {});
    } catch (error) {
        if (!(error instanceof UnauthorizedError)) {
            throw error;
        }
    }
}

/** The signed-in user, or null for a visitor: being signed out is an answer, not an error. */
export async function getSession(): Promise<Me | null> {
    try {
        return await apiGet<Me>("/auth/me");
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            return null;
        }
        throw error;
    }
}

export const sessionQuery = queryOptions({
    queryKey: meQueryKey,
    queryFn: getSession,
    staleTime: 30_000,
});

/**
 * Where login returns to: the page the person came from when it is a path of this site,
 * otherwise the Nyt view. Anything else (another origin, the login page) is refused.
 */
export function loginReturn(from: unknown): string {
    if (
        typeof from !== "string" ||
        !from.startsWith("/") ||
        from.startsWith("//") ||
        from.startsWith("/\\") ||
        from.startsWith("/login")
    ) {
        return "/";
    }
    return from;
}

/** The login page's search: the page to return to. */
export type LoginSearch = { from?: string };

export const parseLoginSearch = (raw: Record<string, unknown>): LoginSearch =>
    typeof raw.from === "string" ? { from: raw.from } : {};
