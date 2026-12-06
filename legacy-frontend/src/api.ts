const apiUrl = import.meta.env.VITE_API_URL || "/api";

export async function apiGet<T>(resource: string): Promise<T> {
    const response = await fetch(`${apiUrl}${resource}`, {
        credentials: "include",
    });

    if (response.status === 401) {
        if (window.location.pathname !== "/login") {
            window.location.href = "/login";
        }
        throw new Error("Unauthorized");
    }

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
}

export async function apiPost<T>(resource: string, body: unknown): Promise<T> {
    const response = await fetch(`${apiUrl}${resource}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
}
