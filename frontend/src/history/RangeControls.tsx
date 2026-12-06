import { Button } from "../components/Button";
import { SegmentedControl } from "../components/SegmentedControl";
import { formatDate } from "../format";
import { strings } from "../strings";
import {
    activeRange,
    atNow,
    canStep,
    type HistorySearch,
    PRESETS,
    type RangeKey,
    selectRange,
    step,
    type Window,
} from "./range";

const s = strings.history;
const SEGMENTS = [...PRESETS, "custom" as const].map((value) => ({
    value,
    label: s.ranges[value],
}));

const CustomDates = ({
    from,
    to,
    onSearch,
}: {
    from: string;
    to: string;
    onSearch: (next: HistorySearch) => void;
}) => (
    <span className="history-dates">
        <label>
            {s.from}{" "}
            <input
                type="date"
                value={from}
                max={to}
                onChange={(e) =>
                    e.target.value &&
                    onSearch({ range: "custom", from: e.target.value, to })
                }
            />
        </label>
        <label>
            {s.to}{" "}
            <input
                type="date"
                value={to}
                min={from}
                onChange={(e) =>
                    e.target.value &&
                    onSearch({ range: "custom", from, to: e.target.value })
                }
            />
        </label>
    </span>
);

/** Range buttons, a custom date pair, and arrows that step one range back or forward. */
export const RangeControls = ({
    search,
    window,
    now,
    onSearch,
}: {
    search: HistorySearch;
    window: Window | null;
    now: Date;
    onSearch: (next: HistorySearch) => void;
}) => {
    const stepping = window !== null && canStep(search);
    const go = (direction: -1 | 1) =>
        window && onSearch(step(search, window, direction, now));
    return (
        <div className="history-range">
            <SegmentedControl<RangeKey>
                label={s.range}
                segments={SEGMENTS}
                value={activeRange(search)}
                onChange={(range) => onSearch(selectRange(range, now))}
            />
            {search.range === "custom" && search.from && search.to && (
                <CustomDates
                    from={search.from}
                    to={search.to}
                    onSearch={onSearch}
                />
            )}
            <div className="history-step">
                <Button
                    aria-label={s.back}
                    disabled={!stepping}
                    onClick={() => go(-1)}
                >
                    ←
                </Button>
                <span className="history-span">
                    {window &&
                        s.span(
                            formatDate(window.from),
                            formatDate(new Date(window.to.getTime() - 1)),
                        )}
                </span>
                <Button
                    aria-label={s.forward}
                    disabled={!stepping || atNow(window, now)}
                    onClick={() => go(1)}
                >
                    →
                </Button>
            </div>
        </div>
    );
};
