const apiUrl = import.meta.env.VITE_API_URL || "";

export async function apiGet<T>(resource: string): Promise<T> {
    const response = await fetch(`${apiUrl}${resource}`);

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
}
