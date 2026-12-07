import type { ReactNode } from "react";
import { strings } from "../strings";
import { ThemeSwitch } from "../ThemeSwitch";

/** The M3 top app bar: the brand, what the page puts in it, and the theme switch last. */
export const AppBar = ({ children }: { children?: ReactNode }) => (
    <header className="topbar">
        <span className="brand">{strings.nav.brand}</span>
        {children}
        <ThemeSwitch />
    </header>
);
