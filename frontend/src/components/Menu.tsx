import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { logout, sessionQuery } from "../auth";
import { strings } from "../strings";
import { type MenuEntry, menuEntries } from "./menuEntries";

/** Small menu behind a button: login for a visitor; Sanomat and logout when signed in. Escape closes it. */
export const Menu = () => {
    const [open, setOpen] = useState(false);
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();
    const session = useQuery(sessionQuery);

    useEffect(() => {
        if (!open) {
            return;
        }
        const el = root.current;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
                button.current?.focus();
            }
        };
        const onFocusOut = (e: FocusEvent) => {
            if (!el?.contains(e.relatedTarget as Node | null)) {
                setOpen(false);
            }
        };
        document.addEventListener("keydown", onKey);
        el?.addEventListener("focusout", onFocusOut);
        return () => {
            document.removeEventListener("keydown", onKey);
            el?.removeEventListener("focusout", onFocusOut);
        };
    }, [open]);

    const signOut = async () => {
        await logout();
        queryClient.clear();
        navigate({ to: "/" });
    };

    const entry = (e: MenuEntry) => {
        switch (e) {
            case "login":
                return (
                    <Link
                        to="/login"
                        search={{ from: location.href }}
                        onClick={() => setOpen(false)}
                    >
                        {strings.nav.login}
                    </Link>
                );
            case "messages":
                return (
                    <Link to="/sanomat" onClick={() => setOpen(false)}>
                        {strings.nav.messages}
                    </Link>
                );
            case "logout":
                return (
                    <button type="button" onClick={signOut}>
                        {strings.nav.logout}
                    </button>
                );
        }
    };

    return (
        <div className="menu" ref={root}>
            <button
                ref={button}
                type="button"
                className="btn btn-text"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
            >
                {strings.nav.menu}
            </button>
            {open && (
                <ul id={id} className="menu-list">
                    {menuEntries(session.data).map((e) => (
                        <li key={e}>{entry(e)}</li>
                    ))}
                </ul>
            )}
        </div>
    );
};
