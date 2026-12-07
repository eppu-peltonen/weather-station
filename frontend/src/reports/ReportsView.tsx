import { Tabs } from "../components/Tabs";
import { strings } from "../strings";
import { MonthView } from "./MonthView";
import { RecordsView } from "./RecordsView";
import type { ReportsSearch } from "./search";
import { YearView } from "./YearView";

type TabKey = "ennatykset" | "kuukausi" | "vuosi";

const TABS = [
    { value: "ennatykset", label: strings.reports.records.title },
    { value: "kuukausi", label: strings.reports.month.title },
    { value: "vuosi", label: strings.reports.year.title },
] as const;

/** The Raportit view: its tabs and the open report. */
export function ReportsView({
    search,
    onSearch,
}: {
    search: ReportsSearch;
    onSearch: (next: ReportsSearch) => void;
}) {
    const tab: TabKey = search.tab ?? "ennatykset";
    return (
        <>
            <Tabs<TabKey>
                label={strings.reports.tabsLabel}
                tabs={TABS}
                value={tab}
                onChange={(next) =>
                    onSearch(next === "ennatykset" ? {} : { tab: next })
                }
            />
            {tab === "kuukausi" && (
                <MonthView search={search} onSearch={onSearch} />
            )}
            {tab === "vuosi" && (
                <YearView search={search} onSearch={onSearch} />
            )}
            {tab === "ennatykset" && (
                <RecordsView search={search} onSearch={onSearch} />
            )}
        </>
    );
}
