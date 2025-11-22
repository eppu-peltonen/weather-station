import "./Header.css";
import { Link } from "@tanstack/react-router";

const Header = () => {
    const headerItems = [
        { name: "Etusivu", link: "/" },
        { name: "Tilastot", link: "/stats" },
        { name: "Kuvaajat", link: "/graph" },
    ];

    return (
        <header className="Header-container">
            <img
                src="/favicon.svg"
                className="Header-logo"
                alt="Sääasema logo"
            />
            <div className="Header-item-container">
                {headerItems.map((item) => (
                    <Link
                        key={item.name}
                        to={item.link}
                        className="Header-item"
                    >
                        {item.name}
                    </Link>
                ))}
            </div>
        </header>
    );
};

export default Header;
