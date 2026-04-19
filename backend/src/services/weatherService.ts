import { sql } from "kysely";
import { db } from "../db";
import type { MinMaxDto, PaginatedResponse, ValueByMonthDto, WeatherLogDto } from "../dtos";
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

export const getMinMaxValues = async <T extends keyof WeatherTable>(
    column: T,
    startDate: Date,
    endDate: Date,
): Promise<MinMaxDto> => {
    const minQuery = await db
        .selectFrom("weather")
        .select((eb) => [eb.ref(column).as("val"), "date"])
        .where("date", ">=", startDate)
        .where("date", "<=", endDate)
        .orderBy(column, (obj) => obj.asc().nullsFirst())
        .limit(1)
        .executeTakeFirst();

    const maxQuery = await db
        .selectFrom("weather")
        .select((eb) => [eb.ref(column).as("val"), "date"])
        .where("date", ">=", startDate)
        .where("date", "<=", endDate)
        .orderBy(column, (obj) => obj.desc().nullsLast())
        .limit(1)
        .executeTakeFirst();

    return {
        min: minQuery?.val != null ? Number(minQuery.val) : null,
        minAt: (minQuery?.date as Date) ?? null,
        max: maxQuery?.val != null ? Number(maxQuery.val) : null,
        maxAt: (maxQuery?.date as Date) ?? null,
    };
};

export const getWeatherLogs = async (params: {
    startDate?: string;
    endDate?: string;
    page: number;
    pageSize: number;
}): Promise<PaginatedResponse<WeatherLogDto>> => {
    let baseQuery = db.selectFrom("weather_log");

    if (params.startDate) {
        baseQuery = baseQuery.where("created_at", ">=", new Date(params.startDate));
    }
    if (params.endDate) {
        const endDate = new Date(params.endDate);
        endDate.setHours(23, 59, 59, 999);
        baseQuery = baseQuery.where("created_at", "<=", endDate);
    }

    const countResult = await baseQuery
        .select(sql<number>`count(*)`.as("total"))
        .executeTakeFirstOrThrow();

    const total = Number(countResult.total);
    const totalPages = Math.ceil(total / params.pageSize);
    const offset = (params.page - 1) * params.pageSize;

    const rows = await baseQuery
        .select(["id", "created_at", "level", "log_message"])
        .orderBy("created_at", "desc")
        .offset(offset)
        .limit(params.pageSize)
        .execute();

    return {
        data: rows,
        total,
        page: params.page,
        pageSize: params.pageSize,
        totalPages,
    };
};
