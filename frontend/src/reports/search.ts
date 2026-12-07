// What the Raportit URL holds: the open tab and that tab's choice.
import {
    integerIn,
    parseSearch as parseRecordsSearch,
    type RecordsSearch,
} from "./records";

/**
 * The Ennätykset tab is unset. `period` is the Kuukausi tab's month and `year` also the Vuosi
 * tab's year, each unset for the current one.
 */
export type ReportsSearch = RecordsSearch & {
    tab?: "kuukausi" | "vuosi";
    period?: string;
};

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Reads the URL's search object once; anything malformed becomes "not set". */
export function parseReportsSearch(
    raw: Record<string, unknown>,
): ReportsSearch {
    if (raw.tab === "vuosi") {
        return { tab: "vuosi", year: integerIn(raw.year, 1000, 9999) };
    }
    if (raw.tab !== "kuukausi") return parseRecordsSearch(raw);
    const { period } = raw;
    return {
        tab: "kuukausi",
        period:
            typeof period === "string" && MONTH.test(period)
                ? period
                : undefined,
    };
}
