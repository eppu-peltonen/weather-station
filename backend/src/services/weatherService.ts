import { sql } from "kysely";
import { db } from "../db";
import type { WeatherTable } from "../models/weather";

export const getAverages = async <T extends keyof WeatherTable>(
    column: T,
    month: number,
    precision = 2,
) => {
    const query = await db
        .selectFrom("weather")
        .where(sql`EXTRACT(MONTH FROM date)`, "=", month)
        .select((x) => [
            sql<number>`EXTRACT(YEAR FROM date)`.as("year"),
            x
                .fn("round", [x.fn("avg", [column]), sql`${precision}`])
                .as("avgValue"),
        ])
        .groupBy("year")
        .orderBy("year")
        .execute();

    return query;
};
