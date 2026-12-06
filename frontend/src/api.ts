const apiUrl = import.meta.env.VITE_API_URL || "/api";

/** The backend answered with a non-success status. */
export class ApiError extends Error {
    readonly status: number;

    constructor(status: number) {
        super(`HTTP error! status: ${status}`);
        this.name = "ApiError";
        this.status = status;
    }
}

/** The session cookie is missing or expired (HTTP 401). */
export class UnauthorizedError extends ApiError {
    constructor() {
        super(401);
        this.name = "UnauthorizedError";
    }
}

async function parse<T>(response: Response): Promise<T> {
    if (response.status === 401) {
        throw new UnauthorizedError();
    }
    if (!response.ok) {
        throw new ApiError(response.status);
    }
    return (await response.json()) as T;
}

export async function apiGet<T>(resource: string): Promise<T> {
    return parse<T>(
        await fetch(`${apiUrl}${resource}`, { credentials: "include" }),
    );
}

export async function apiPost<T>(resource: string, body: unknown): Promise<T> {
    return parse<T>(
        await fetch(`${apiUrl}${resource}`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        }),
    );
}
