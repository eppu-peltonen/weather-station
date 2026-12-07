import type { ReactNode } from "react";

/** The three M3 cards: filled, elevated and outlined. */
export type CardVariant = "filled" | "elevated" | "outlined";

export const Card = ({
    title,
    variant = "elevated",
    children,
}: {
    title?: string;
    variant?: CardVariant;
    children: ReactNode;
}) => (
    <section className={`card card-${variant}`}>
        {title && <h3>{title}</h3>}
        {children}
    </section>
);
