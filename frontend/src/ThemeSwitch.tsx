import { useState } from "react";
import { Icon } from "./components/Icon";
import { strings } from "./strings";
import { chooseTheme, currentTheme } from "./theme";

/** An M3 icon button showing the theme it switches to. */
export const ThemeSwitch = () => {
    const [theme, setTheme] = useState(currentTheme);
    const next = theme === "dark" ? "light" : "dark";
    const label =
        next === "dark" ? strings.themeSwitch.dark : strings.themeSwitch.light;

    return (
        <button
            type="button"
            className="icon-btn"
            aria-label={label}
            title={label}
            onClick={() => {
                chooseTheme(next);
                setTheme(next);
            }}
        >
            <Icon name={next === "dark" ? "darkMode" : "lightMode"} />
        </button>
    );
};
