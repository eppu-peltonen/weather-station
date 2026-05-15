import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { queryClient } from "../queryClient";
import { login } from "../services/authService";

const Login = () => {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await login(username, password);
            await queryClient.invalidateQueries({ queryKey: ["me"] });
            router.navigate({ to: "/" });
        } catch {
            setError("Väärä käyttäjätunnus tai salasana");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="container container-sm" style={{ paddingTop: "4rem" }}>
            <div className="row">
                <div className="col">
                    <h2>Kirjaudu sisään</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="username">Käyttäjätunnus</label>
                            <input
                                id="username"
                                type="text"
                                className="input-block"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                disabled={loading}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="password">Salasana</label>
                            <input
                                id="password"
                                type="password"
                                className="input-block"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={loading}
                                required
                            />
                        </div>
                        {error && (
                            <p className="text-error" style={{ marginBottom: "1rem" }}>
                                {error}
                            </p>
                        )}
                        <button
                            type="submit"
                            className="paper-btn btn-primary btn-large"
                            disabled={loading}
                        >
                            {loading ? "Kirjaudutaan..." : "Kirjaudu"}
                        </button>
                    </form>
                </div>
            </div>
        </main>
    );
};

export const Route = createFileRoute("/login")({ component: Login });
