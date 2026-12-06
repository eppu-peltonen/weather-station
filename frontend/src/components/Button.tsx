import type { ButtonHTMLAttributes } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
    variant?: "primary" | "secondary";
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
