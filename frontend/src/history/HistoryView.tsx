import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api";
import { Tabs } from "../components/Tabs";
import { strings } from "../strings";
import { HistoryCharts } from "./HistoryCharts";
import { IndoorToggle } from "./IndoorToggle";
import { PatternsView } from "./PatternsView";
import { RangeControls } from "./RangeControls";
import { type HistorySearch, resolveWindow } from "./range";

type MetaDto = { first: string | null; measures: string[] };
type TabKey = "historia" | "kuviot";

const TABS = [
    { value: "historia", label: strings.history.tabs.historia },
    { value: "kuviot", label: strings.history.tabs.kuviot },
] as const;

/** The Historia view: its tabs, the range controls and the charts of the chosen span. */
export function HistoryView({
    search,
    onSearch,
}: {
    search: HistorySearch;
    onSearch: (next: HistorySearch) => void;
}) {
    const now = new Date();
    const indoor = search.indoor === true;
    const patterns = search.tab === "kuviot";
    // Range changes keep the toggle, the tab and the measure, and the other way round.
    const keep = (next: HistorySearch) =>
        onSearch({
            ...next,
            indoor: indoor ? true : undefined,
            tab: search.tab,
            measure: search.measure,
        });
    const meta = useQuery({
        queryKey: ["meta"],
        queryFn: () => apiGet<MetaDto>("/meta"),
    });
    const first = meta.data?.first ? Date.parse(meta.data.first) : null;
    const window = resolveWindow(search, now, first);
    const chart = {
        window,
        windowKnown: meta.isSuccess,
        metaFailed: meta.isError && search.range === "all",
        onMetaRetry: () => meta.refetch(),
    };
    return (
        <>
            <Tabs<TabKey>
                label={strings.history.tabsLabel}
                tabs={TABS}
                value={patterns ? "kuviot" : "historia"}
                onChange={(tab) =>
                    onSearch({
                        ...search,
                        tab: tab === "kuviot" ? "kuviot" : undefined,
                    })
                }
            />
            <RangeControls
                search={search}
                window={window}
                now={now}
                onSearch={keep}
            />
            {patterns ? (
                <PatternsView
                    chart={chart}
                    measure={search.measure}
                    onMeasure={(measure) => onSearch({ ...search, measure })}
                    onDay={(day) =>
                        onSearch({
                            range: "custom",
                            from: day,
                            to: day,
                            indoor: indoor ? true : undefined,
                        })
                    }
                />
            ) : (
                <>
                    <IndoorToggle
                        checked={indoor}
                        onChange={(on) =>
                            onSearch({
                                ...search,
                                indoor: on ? true : undefined,
                            })
                        }
                    />
                    <HistoryCharts
                        chart={chart}
                        indoor={indoor}
                        measures={meta.data?.measures}
                    />
                </>
            )}
        </>
    );
}
