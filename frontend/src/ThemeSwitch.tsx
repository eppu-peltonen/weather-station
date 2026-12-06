import { useState } from "react";
import { strings } from "./strings";
import { chooseTheme, currentTheme } from "./theme";

export const ThemeSwitch = () => {
    const [theme, setTheme] = useState(currentTheme);
    const next = theme === "dark" ? "light" : "dark";

    return (
        <button
            type="button"
            className="theme-switch"
            onClick={() => {
                chooseTheme(next);
                setTheme(next);
            }}
        >
            {next === "dark"
                ? strings.themeSwitch.dark
                : strings.themeSwitch.light}
        </button>
    );
};
