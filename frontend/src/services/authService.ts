import { apiGet, apiPost } from "../api";
import type { LoginRequestDto, MeDto } from "../dtos";

export async function login(username: string, password: string): Promise<MeDto> {
    const body: LoginRequestDto = { username, password };
    return apiPost<MeDto>("/api/auth/login", body);
}

export async function logout(): Promise<void> {
    await apiPost<unknown>("/api/auth/logout", {});
}

export async function getMe(): Promise<MeDto> {
    return apiGet<MeDto>("/api/auth/me");
}
