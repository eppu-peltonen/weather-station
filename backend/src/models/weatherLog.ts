import type {
    ColumnType,
    Generated,
    Selectable,
} from "kysely";

export interface WeatherLogTable {
    id: Generated<number>;
    created_at: ColumnType<Date, string | undefined, never>;
    level: string;
    log_message: string | null;
}

export type WeatherLog = Selectable<WeatherLogTable>;
