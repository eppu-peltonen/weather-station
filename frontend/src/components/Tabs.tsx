import { type KeyboardEvent, useRef } from "react";

export type Tab<T extends string> = { value: T; label: string };

/** Index the key moves to, or undefined when the key is not a tab key. */
export function targetIndex(key: string, index: number, count: number) {
    switch (key) {
        case "ArrowRight":
            return (index + 1) % count;
        case "ArrowLeft":
            return (index - 1 + count) % count;
        case "Home":
            return 0;
        case "End":
            return count - 1;
        default:
            return undefined;
    }
}

/** Tab list with roving focus; the caller renders the panel for `value`. */
export const Tabs = <T extends string>({
    label,
    tabs,
    value,
    onChange,
}: {
    label: string;
    tabs: readonly Tab<T>[];
    value: T;
    onChange: (value: T) => void;
}) => {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);

    const onKeyDown = (event: KeyboardEvent, index: number) => {
        const target = targetIndex(event.key, index, tabs.length);
        if (target === undefined) {
            return;
        }
        event.preventDefault();
        onChange(tabs[target].value);
        refs.current[target]?.focus();
    };

    return (
        <div role="tablist" aria-label={label} className="tabs">
            {tabs.map((t, i) => (
                <button
                    key={t.value}
                    ref={(el) => {
                        refs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={t.value === value}
                    tabIndex={t.value === value ? 0 : -1}
                    className="tab"
                    onClick={() => onChange(t.value)}
                    onKeyDown={(e) => onKeyDown(e, i)}
                >
                    {t.label}
                </button>
            ))}
        </div>
    );
};
