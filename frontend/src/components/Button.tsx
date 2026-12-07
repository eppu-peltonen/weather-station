import type { ButtonHTMLAttributes } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
    /** Filled, outlined and text buttons of M3. */
    variant?: "primary" | "secondary" | "text";
};

export const Button = ({
    variant = "secondary",
    className,
    ...rest
}: Props) => (
    <button
        type="button"
        className={`btn btn-${variant}${className ? ` ${className}` : ""}`}
        {...rest}
    />
);
