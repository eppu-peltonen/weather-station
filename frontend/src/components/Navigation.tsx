import { Link } from "@tanstack/react-router";
import { strings } from "../strings";
import { AppBar } from "./AppBar";
import { Icon, type IconName } from "./Icon";
import { Menu } from "./Menu";

const destinations = [
    { to: "/", label: strings.nav.now, icon: "home" },
    { to: "/historia", label: strings.nav.history, icon: "history" },
    { to: "/vertailu", label: strings.nav.compare, icon: "barChart" },
    { to: "/raportit", label: strings.nav.reports, icon: "description" },
] as const satisfies readonly { to: string; label: string; icon: IconName }[];

/** The destinations sit in the top app bar from 640 px up, in a bottom navigation bar under it: the layout is CSS only. */
export const Navigation = () => (
    <AppBar>
        <nav aria-label={strings.nav.label} className="mainnav">
            {destinations.map((d) => (
                <Link
                    key={d.to}
                    to={d.to}
                    activeOptions={{ exact: d.to === "/" }}
                    className="nav-item"
                >
                    <span className="nav-indicator">
                        <Icon name={d.icon} />
                    </span>
                    <span className="nav-label">{d.label}</span>
                </Link>
            ))}
        </nav>
        <Menu />
    </AppBar>
);
