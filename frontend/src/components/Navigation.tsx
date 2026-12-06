import { Link } from "@tanstack/react-router";
import { strings } from "../strings";
import { Menu } from "./Menu";

/** Bottom bar under 640 px, top bar above: the layout is CSS only. */
export const Navigation = () => (
    <header className="topbar">
        <span className="brand">{strings.nav.brand}</span>
        <nav aria-label={strings.nav.label} className="mainnav">
            <Link to="/" activeOptions={{ exact: true }}>
                {strings.nav.now}
            </Link>
            <Link to="/historia">{strings.nav.history}</Link>
            <Link to="/vertailu">{strings.nav.compare}</Link>
            <Link to="/raportit">{strings.nav.reports}</Link>
        </nav>
        <Menu />
    </header>
);
