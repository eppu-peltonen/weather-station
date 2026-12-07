// Which all-time station records today has set. /api/records only counts complete days, so
// for most of today its records are the ones to beat; once today is complete, they include it.
import { isoDayOf } from "../format";
import {
    formatRecordValue,
    type RecordDto,
    type RecordsDto,
} from "../reports/records";
import { strings } from "../strings";
import type { CurrentDto } from "./current";

/** The records one day can set; the wettest month and the dry spell span many days. */
const DAY_KINDS = [
    "temp_max",
    "temp_min",
    "daily_swing",
    "wettest_day",
    "gust_max",
    "pressure_max",
    "pressure_min",
] as const;
type DayKind = (typeof DAY_KINDS)[number];

/** The records where a lower value is the more extreme one. */
const LOWEST: readonly DayKind[] = ["temp_min", "pressure_min"];

function todaysValues(
    current: CurrentDto,
): Record<DayKind, number | undefined> {
    const min = (field: string) => current.today?.[field]?.min?.value;
    const max = (field: string) => current.today?.[field]?.max?.value;
    const low = min("temp_c");
    const high = max("temp_c");
    return {
        temp_max: high,
        temp_min: low,
        daily_swing:
            low === undefined || high === undefined ? undefined : high - low,
        wettest_day: current.values.rain ?? undefined,
        gust_max: max("wind_gust"),
        pressure_max: max("pressure"),
        pressure_min: min("pressure"),
    };
}

/** The value today holds the record with, or null. Equalling an earlier day is no new record. */
function newValue(
    kind: DayKind,
    record: RecordDto,
    value: number | undefined,
    today: string,
): number | null {
    const beats =
        value !== undefined &&
        (LOWEST.includes(kind) ? value < record.value : value > record.value);
    if (beats) return value;
    return record.date === today ? record.value : null;
}

/**
 * The note Nyt shows, or null when today has set no record. `records` is the all-time scope;
 * a newest observation from an earlier day than `now` says nothing about today.
 */
export function newRecordNote(
    current: CurrentDto,
    records: RecordsDto,
    now: Date,
): string | null {
    const today = isoDayOf(now);
    if (isoDayOf(new Date(current.date)) !== today) return null;
    const values = todaysValues(current);
    const set = DAY_KINDS.flatMap((kind) => {
        const record = records[kind];
        if (!record) return [];
        const value = newValue(kind, record, values[kind], today);
        if (value === null) return [];
        const label = strings.reports.records.kinds[kind];
        return [`${label} ${formatRecordValue(kind, value)}`];
    });
    return set.length ? strings.now.newRecord(set.join(", ")) : null;
}
