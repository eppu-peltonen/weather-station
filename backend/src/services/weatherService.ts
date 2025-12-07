import { sql } from "kysely";
import { db } from "../db";
import type { ValueByMonthDto } from "../dtos";
import type { WeatherTable } from "../models/weather";

export const getMonthlyAverages = async <T extends keyof WeatherTable>(
    column: T,
    month: number,
    precision = 2,
): Promise<ValueByMonthDto[]> => {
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

    return query.map((row) => ({
        year: row.year,
        value: Number(row.avgValue),
    }));
};
