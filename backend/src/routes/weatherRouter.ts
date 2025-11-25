import express, { type Request, type Response } from "express";
import { db } from "../db.ts";
import type { WeatherLatestDto } from "../types/weatherLatestDto.ts";
import { roundToPrecision } from "../helpers.ts";

const weatherRouter = express.Router();

weatherRouter.get("/", (req: Request, res: Response) => {
    res.send(new Date().toString());
});

weatherRouter.get("/latest", async (req: Request, res: Response) => {
	const latestWeather = await db
		.selectFrom("weather")
		.select([
			"date",
			"temp_c",
			"temp_in_c",
			"humidity",
			"humidity_in",
		])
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

export default weatherRouter;
