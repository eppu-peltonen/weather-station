import "./Header.css";
import { Link } from "@tanstack/react-router";

const Header = () => {
    const headerItems = [
        { name: "Etusivu", link: "/" },
        { name: "Kuvaajat", link: "/graph" },
        { name: "Tilastot", link: "/stats" },
        { name: "Sanomat", link: "/logs" },
    ];

    return (
        <header className="Header-container paper container container-lg">
            <div className="Header-logo-container">
                <img
                    src="/favicon.svg"
                    className="Header-logo"
                    alt="Sääasema logo"
                />
            </div>
            <div className="Header-item-container">
                {headerItems.map((item) => (
                    <Link className="paper-btn" key={item.link} to={item.link}>
                        {item.name}
                    </Link>
                ))}
            </div>
        </header>
    );
};

export default Header;
