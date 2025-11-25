const API_URL = import.meta.env.VITE_API_URL || "";

console.log("API_URL:", API_URL);

export async function apiGet<T>(url: string): Promise<T> {
    const response = await fetch(`${API_URL}${url}`);

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
}
