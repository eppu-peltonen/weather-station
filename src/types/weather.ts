import { ColumnType, Generated, Insertable, Selectable, Updateable } from "kysely";

export interface Database {
    weather: WeatherTable;
}

// This interface describes the `person` table to Kysely. Table
// interfaces should only be used in the `Database` type above
// and never as a result type of a query!. See the `Person`,
// `NewPerson` and `PersonUpdate` types below.
export interface WeatherTable {
    id: Generated<number>;
    date_utc: number | null; // Epoch time in seconds
    temp_c: number | null;
    humidity: number | null;
    wind_speed_kph: number | null;
    wind_gust_kph: number | null;
    max_daily_gust_kph: number | null;
    wind_dir: number | null;
    wind_dir_avg10m: number | null;
    uv: number | null;
    solar_radiation: number | null;
    hourly_rain_mm: number | null;
    event_rain_mm: number | null;
    daily_rain_mm: number | null;
    weekly_rain_mm: number | null;
    monthly_rain_mm: number | null;
    yearly_rain_mm: number | null;
    batt_out: number | null;
    temp_in_c: number | null;
    humidity_in: number | null;
    barom_rel_in: number | null; // Relative barometric pressure, hPa
    barom_abs_in: number | null; // Absolute barometric pressure, hPa
    batt_in: number | null;
    feels_like: number | null;
    feels_like_in: number | null;
    dew_point: number | null;
    dew_point_in: number | null;
    last_rain: Date | null;
    date: Date;
    pass: string | null;
    loc: string | null;
    created_at: ColumnType<Date, string | undefined, never>;
    updated_at: ColumnType<Date, string | undefined, string | undefined>;
}

export type Weather = Selectable<WeatherTable>;
export type NewWeather = Insertable<WeatherTable>;
export type WeatherUpdate = Updateable<WeatherTable>;
