import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { logout } from "../auth";
import { strings } from "../strings";

/** Small menu behind a button: Sanomat and logout. Escape closes it. */
export const Menu = () => {
    const [open, setOpen] = useState(false);
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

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
        navigate({ to: "/login" });
    };

    return (
        <div className="menu" ref={root}>
            <button
                ref={button}
                type="button"
                className="btn btn-secondary"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
            >
                {strings.nav.menu}
            </button>
            {open && (
                <ul id={id} className="menu-list">
                    <li>
                        <Link to="/sanomat" onClick={() => setOpen(false)}>
                            {strings.nav.messages}
                        </Link>
                    </li>
                    <li>
                        <button type="button" onClick={signOut}>
                            {strings.nav.logout}
                        </button>
                    </li>
                </ul>
            )}
        </div>
    );
};
