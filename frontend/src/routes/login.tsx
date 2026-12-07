import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { login, meQueryKey } from "../auth";
import { AppBar } from "../components/AppBar";
import { strings } from "../strings";

const Login = () => {
    const router = useRouter();
    const queryClient = useQueryClient();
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
            await queryClient.invalidateQueries({ queryKey: meQueryKey });
            router.navigate({ to: "/" });
        } catch {
            setError(strings.login.failed);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <AppBar />
            <main className="login">
                <form className="card card-outlined" onSubmit={handleSubmit}>
                    <h2>{strings.login.title}</h2>
                    <label className="field">
                        {strings.login.username}
                        <input
                            type="text"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            disabled={loading}
                            required
                        />
                    </label>
                    <label className="field">
                        {strings.login.password}
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                            required
                        />
                    </label>
                    {error && (
                        <p className="login-error" role="alert">
                            {error}
                        </p>
                    )}
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                    >
                        {loading
                            ? strings.login.submitting
                            : strings.login.submit}
                    </button>
                </form>
            </main>
        </>
    );
};

export const Route = createFileRoute("/login")({ component: Login });
