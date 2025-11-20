import { Kysely, sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
    await db.schema
        .createTable("weather")
        .addColumn("id", "serial", (col) => col.primaryKey())
        .addColumn("date_utc", "bigint")
        .addColumn("temp_c", "numeric")
        .addColumn("humidity", "integer")
        .addColumn("wind_speed_kph", "numeric")
        .addColumn("wind_gust_kph", "numeric")
        .addColumn("max_daily_gust_kph", "numeric")
        .addColumn("wind_dir", "integer")
        .addColumn("wind_dir_avg10m", "integer")
        .addColumn("uv", "integer")
        .addColumn("solar_radiation", "numeric")
        .addColumn("hourly_rain_mm", "numeric")
        .addColumn("event_rain_mm", "numeric")
        .addColumn("daily_rain_mm", "numeric")
        .addColumn("weekly_rain_mm", "numeric")
        .addColumn("monthly_rain_mm", "numeric")
        .addColumn("yearly_rain_mm", "numeric")
        .addColumn("batt_out", "integer")
        .addColumn("temp_in_c", "numeric")
        .addColumn("humidity_in", "integer")
        .addColumn("barom_rel_in", "numeric")
        .addColumn("barom_abs_in", "numeric")
        .addColumn("batt_in", "integer")
        .addColumn("feels_like", "numeric")
        .addColumn("feels_like_in", "numeric")
        .addColumn("dew_point", "numeric")
        .addColumn("dew_point_in", "numeric")
        .addColumn("last_rain", "timestamp")
        .addColumn("date", "timestamp", (col) => col.notNull().unique())
        .addColumn("pass", "varchar(255)")
        .addColumn("loc", "varchar(255)")
        .addColumn("created_at", "timestamp", (col) => col.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
        .addColumn("updated_at", "timestamp", (col) => col.defaultTo(sql`CURRENT_TIMESTAMP`))
        .execute();

    // Create index on date_utc
    await db.schema.createIndex("weather_date_utc_idx").on("weather").column("date_utc").execute();
}

export async function down(db: Kysely<any>): Promise<void> {
    await db.schema.dropTable("weather").execute();
}
