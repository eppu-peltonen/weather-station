import type { Palette } from "./types";

export const palette: Palette = {
    surface: "#fff",
    surfaceContainer: "#fff",
    onSurface: "#000",
    onSurfaceVariant: "#666",
    outlineVariant: "#ccc",
    measures: {
        "outdoor-temp": "#a00",
        "indoor-temp": "#630",
        rain: "#00a",
        humidity: "#0aa",
        pressure: "#80a",
        wind: "#0a0",
        sun: "#a80",
    },
    heat: { cold: "#00f", neutral: "#eee", hot: "#f00" },
    fontSans: "sans-serif",
    bodySmall: 12,
    bodyMedium: 14,
    shapeMedium: 12,
    elevation: "none",
    labelWidth: 640,
};
