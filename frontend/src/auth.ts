import { apiGet, apiPost } from "./api";

export type Me = { username: string };

type LoginRequest = { username: string; password: string };

/** Query key of the signed-in user; the route guard and login share it. */
export const meQueryKey = ["me"] as const;

export function login(username: string, password: string): Promise<Me> {
    const body: LoginRequest = { username, password };
    return apiPost<Me>("/auth/login", body);
}

export async function logout(): Promise<void> {
    await apiPost<unknown>("/auth/logout", {});
}

export function getMe(): Promise<Me> {
    return apiGet<Me>("/auth/me");
}
