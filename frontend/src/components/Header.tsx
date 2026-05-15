import "./Header.css";
import { Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getMe, logout } from "../services/authService";
import { queryClient } from "../queryClient";

const Header = () => {
    const router = useRouter();
    const { data: me } = useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: 30_000 });

    const handleLogout = async () => {
        await logout();
        queryClient.removeQueries({ queryKey: ["me"] });
        router.navigate({ to: "/login" });
    };

    const headerItems = [
        { name: "Sää nyt", link: "/" },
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
                {me && (
                    <button
                        type="button"
                        className="paper-btn btn-danger-outline"
                        onClick={handleLogout}
                    >
                        Kirjaudu ulos
                    </button>
                )}
            </div>
        </header>
    );
};

export default Header;

