import express, { type Request, type Response } from "express";
import { sql } from "kysely";
import { db } from "../db.ts";
import { roundToPrecision } from "../helpers.ts";
import type { WeatherLatestDto } from "../types/weatherLatestDto.ts";

const weatherRouter = express.Router();

weatherRouter.get("/", (_req: Request, res: Response) => {
    res.send(new Date().toString());
});

weatherRouter.get("/latest", async (_req: Request, res: Response) => {
    const latestWeather = await db
        .selectFrom("weather")
        .select(["date", "temp_c", "temp_in_c", "humidity", "humidity_in"])
        .orderBy("date", "desc")
        .limit(1)
        .executeTakeFirst();

    if (!latestWeather) {
        return res.status(404).json({ message: "No weather data found" });
    }

    const weatherDto: WeatherLatestDto = {
        date: latestWeather.date,
        temp_c: roundToPrecision(latestWeather.temp_c, 1),
        temp_in_c: roundToPrecision(latestWeather.temp_in_c, 1),
        humidity: latestWeather.humidity,
        humidity_in: latestWeather.humidity_in,
    };

    res.json(weatherDto);
});

weatherRouter.get(
    "/monthlyAverageTemperatures/:month",
    async (req: Request, res: Response) => {
        const month = Number(req.params.month);
        if (Number.isNaN(month)) {
            return res.status(400).json({ message: "Invalid month parameter" });
        }

        const query = await db
            .selectFrom("weather")
            .where(sql`EXTRACT(MONTH FROM date)`, "=", month)
            .select((x) => [
                sql<number>`EXTRACT(YEAR FROM date	)`.as("year"),
                x.fn("round", [x.fn("avg", ["temp_c"]), sql`2`]).as("avgTempC"),
            ])
            .groupBy("year")
            .orderBy("year")
            .execute();

        const result = query.map((item) => ({
            year: Number(item.year),
            avgTempC: Number(item.avgTempC),
        }));

        res.json(result);
    },
);

export default weatherRouter;
