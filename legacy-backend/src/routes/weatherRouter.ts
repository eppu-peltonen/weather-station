import express, { type Request, type Response } from "express";
import { sql } from "kysely";
import { db } from "../db.ts";
import type {
    ValueByMonthDto,
    ValueByYearDto,
    WeatherLatestDto,
} from "../dtos.ts";
import { roundToPrecision } from "../helpers.ts";
import {
    getMinMaxValues,
    getMonthlyAverages,
    getWeatherLogs,
} from "../services/weatherService.ts";

const weatherRouter = express.Router();

weatherRouter.get("/", (_req: Request, res: Response) => {
    res.send(new Date().toString());
});

weatherRouter.get("/latest", async (_req: Request, res: Response) => {
    const latestWeather = await db
        .selectFrom("weather")
        .select([
            "date",
            "temp_c",
            "temp_in_c",
            "humidity",
            "humidity_in",
            "daily_rain_mm",
        ])
        .orderBy("date", "desc")
        .limit(1)
        .executeTakeFirst();

    if (!latestWeather) {
        return res.status(404).json({ message: "No weather data found" });
    }

    const startOfDay = new Date(latestWeather.date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(latestWeather.date);
    endOfDay.setHours(23, 59, 59, 999);

    const minMaxTemp = await getMinMaxValues("temp_c", startOfDay, endOfDay);

    const weatherDto: WeatherLatestDto = {
        date: latestWeather.date,
        temp_c: roundToPrecision(latestWeather.temp_c, 1),
        temp_in_c: roundToPrecision(latestWeather.temp_in_c, 1),
        humidity: latestWeather.humidity,
        humidity_in: latestWeather.humidity_in,
        daily_rain_mm: latestWeather.daily_rain_mm,
        daily_min_temp: roundToPrecision(minMaxTemp.min, 1),
        daily_min_temp_at: minMaxTemp.minAt,
        daily_max_temp: roundToPrecision(minMaxTemp.max, 1),
        daily_max_temp_at: minMaxTemp.maxAt,
    };

    res.json(weatherDto);
});

weatherRouter.get(
    "/monthlyAvgTemps/:month",
    async (req: Request, res: Response) => {
        const month = Number(req.params.month);
        if (Number.isNaN(month)) {
            return res.status(400).json({ message: "Invalid month parameter" });
        }

        const avgTemps = await getMonthlyAverages("temp_c", month, 1);

        res.json(avgTemps);
    },
);

weatherRouter.get(
    "/monthlyAvgIndoorTemps/:month",
    async (req: Request, res: Response) => {
        const month = Number(req.params.month);

        if (Number.isNaN(month)) {
            return res.status(400).json({ message: "Invalid month parameter" });
        }

        const avgTemps = await getMonthlyAverages("temp_in_c", month, 1);

        res.json(avgTemps);
    },
);

weatherRouter.get(
    "/monthlyRain/:month",
    async (req: Request, res: Response) => {
        const month = Number(req.params.month);
        if (Number.isNaN(month)) {
            return res.status(400).json({ message: "Invalid month parameter" });
        }

        // get last monthly_rain_mm for each year in the given month. monthly_rain_mm cumulates over the month.
        const monthlyRain = await db
            .selectFrom("weather")
            .where(sql`EXTRACT(MONTH FROM date)`, "=", month)
            .select((x) => [
                sql<number>`EXTRACT(YEAR FROM date)`.as("year"),
                x.fn("max", ["monthly_rain_mm"]).as("monthly_rain_mm"),
            ])
            .groupBy("year")
            .orderBy("year")
            .execute();

        const result: ValueByMonthDto[] = monthlyRain.map((row) => {
            const roundedMonthlyRain = roundToPrecision(
                Number(row.monthly_rain_mm),
                1,
            );
            return {
                year: row.year,
                value: roundedMonthlyRain,
            };
        });

        res.json(result);
    },
);

weatherRouter.get("/weatherDataYears", async (_req: Request, res: Response) => {
    const years = await db
        .selectFrom("weather")
        .select(sql<number>`EXTRACT(YEAR FROM date)`.as("year"))
        .distinct()
        .execute();

    const result = years.map((y) => y.year);

    res.json(result);
});

weatherRouter.get(
    "/avgTempsByYear/:year",
    async (req: Request, res: Response) => {
        const year = Number(req.params.year);
        if (!year) {
            return;
        }

        const avgTemps = await db
            .selectFrom("weather")
            .where(sql`EXTRACT(YEAR FROM date)`, "=", year)
            .select((x) => [
                sql<number>`EXTRACT(MONTH FROM date)`.as("Month"),
                x.fn<number>("avg", ["temp_c"]).as("avgTemp"),
            ])
            .groupBy(["Month"])
            .orderBy("Month")
            .execute();

        const result: ValueByYearDto[] = avgTemps.map((row) => {
            return {
                month: row.Month,
                value: roundToPrecision(row.avgTemp, 1),
            };
        });

        res.json(result);
    },
);

weatherRouter.get("/logs", async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 50));
    const startDate = typeof req.query.startDate === "string" ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === "string" ? req.query.endDate : undefined;

    if (startDate && Number.isNaN(Date.parse(startDate))) {
        return res.status(400).json({ message: "Invalid startDate parameter" });
    }
    if (endDate && Number.isNaN(Date.parse(endDate))) {
        return res.status(400).json({ message: "Invalid endDate parameter" });
    }

    const result = await getWeatherLogs({ startDate, endDate, page, pageSize });
    res.json(result);
});

export default weatherRouter;
