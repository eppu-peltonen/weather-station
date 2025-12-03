import express, { type Request, type Response } from "express";
import { sql } from "kysely";
import { db } from "../db.ts";
import type { WeatherLatestDto } from "../dtos/weatherLatestDto.ts";
import { roundToPrecision } from "../helpers.ts";
import { getAverages } from "../services/weatherService.ts";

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

        const avgTemps = await getAverages("temp_c", month, 2);

        const result = avgTemps.map((item) => ({
            year: item.year,
            avgTempC: Number(item.avgValue),
        }));

        res.json(result);
    },
);

export default weatherRouter;
