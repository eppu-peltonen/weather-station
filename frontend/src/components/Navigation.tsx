import { Link } from "@tanstack/react-router";
import { Menu } from "./Menu";

/** Bottom bar under 640 px, top bar above: the layout is CSS only. */
export const Navigation = () => (
    <header className="topbar">
        <span className="brand">Sääasema</span>
        <nav aria-label="Päävalikko" className="mainnav">
            <Link to="/" activeOptions={{ exact: true }}>
                Nyt
            </Link>
            <Link to="/historia">Historia</Link>
            <Link to="/vertailu">Vertailu</Link>
            <Link to="/raportit">Raportit</Link>
        </nav>
        <Menu />
    </header>
);
