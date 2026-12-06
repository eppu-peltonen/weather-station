export type Theme = "light" | "dark";

const storageKey = "theme";

const isTheme = (value: unknown): value is Theme =>
    value === "light" || value === "dark";

// The stored manual choice, or null to follow the system setting.
export const storedTheme = (): Theme | null => {
    const value = localStorage.getItem(storageKey);
    return isTheme(value) ? value : null;
};

export const applyTheme = (theme: Theme | null) => {
    if (theme === null) {
        document.documentElement.removeAttribute("data-theme");
    } else {
        document.documentElement.setAttribute("data-theme", theme);
    }
};

export const chooseTheme = (theme: Theme) => {
    localStorage.setItem(storageKey, theme);
    applyTheme(theme);
};

export const currentTheme = (): Theme =>
    isTheme(document.documentElement.dataset.theme)
        ? document.documentElement.dataset.theme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";

// Calls `onChange` when the theme changes: a manual choice or the system setting.
export const subscribeTheme = (onChange: () => void) => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
    });
    media.addEventListener("change", onChange);
    return () => {
        observer.disconnect();
        media.removeEventListener("change", onChange);
    };
};
