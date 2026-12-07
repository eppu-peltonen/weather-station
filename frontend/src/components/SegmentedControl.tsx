import { useId } from "react";
import { Icon } from "./Icon";

export type Segment<T extends string> = { value: T; label: string };

/** A group of native radio buttons: arrow keys move, Tab enters and leaves. */
export const SegmentedControl = <T extends string>({
    label,
    segments,
    value,
    onChange,
}: {
    label: string;
    segments: readonly Segment<T>[];
    value: T;
    onChange: (value: T) => void;
}) => {
    const name = useId();
    return (
        <fieldset className="segmented">
            <legend className="visually-hidden">{label}</legend>
            {segments.map((s) => (
                <label key={s.value} className="segmented-option">
                    <input
                        type="radio"
                        name={name}
                        checked={s.value === value}
                        onChange={() => onChange(s.value)}
                    />
                    <span>
                        {s.value === value && <Icon name="check" />}
                        {s.label}
                    </span>
                </label>
            ))}
        </fieldset>
    );
};
