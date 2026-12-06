import { useState } from "react";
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
            {next === "dark" ? "Tumma teema" : "Vaalea teema"}
        </button>
    );
};
