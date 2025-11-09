import { db } from "../db.ts";
import { convertWeatherData } from "../helpers/convert.ts";
import { WeatherData } from "../types/weatherResponse.ts";

const macAddress = process.env.DEVICE_MAC_ADDRESS;
const baseUrl = process.env.BASE_URL;
const apiKey = process.env.API_KEY;
const appKey = process.env.APP_KEY;

const DATA_LIMIT = 288; // Maximum data points per Ambient Weather API request
const RATE_LIMIT_DELAY_MS = 1000; // 1 second delay to respect API rate limits

/**
 * Fetch weather data from Ambient Weather API.
 */
const fetchWeatherData = async (
    endDate: Date,
    limit: number
): Promise<WeatherData[]> => {
    if (!baseUrl || !macAddress || !apiKey || !appKey) {
        console.error(
            "Server configuration error: Environment variables missing."
        );
        return [];
    }

    const date = endDate.toISOString();
    const url = `${baseUrl}/${macAddress}?apiKey=${apiKey}&applicationKey=${appKey}&limit=${limit}&endDate=${date}`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            console.error(
                `Error fetching data: ${response.status} ${response.statusText}`
            );
            return [];
        }
        return (await response.json()) as WeatherData[];
    } catch (error) {
        console.error("Error fetching weather data: ", error);
        return [];
    }
};

/**
 * Job that fills in missing weather data points at application startup.
 * If empty database, will continue until no more historical data is found.
 */
const fillWeatherData = async () => {
    let fetchEndDate = new Date();
    let totalDataPointsFetched = 0;
    let batchNumber = 0;

    console.log("\n" + "=".repeat(50));
    console.log(
        `Starting initial data load from ${fetchEndDate.toISOString()} UTC`
    );
    console.log("=".repeat(50));

    const latestDate = await db
        .selectFrom("weather")
        .select("date")
        .orderBy("date", "desc")
        .limit(1)
        .executeTakeFirst();

    console.log(
        latestDate
            ? `\nDatabase has data until ${latestDate.date.toISOString()}. Will fetch newer data.`
            : "Empty database. Will fetch all historical data."
    );

    // Loop until break conditions
    while (true) {
        batchNumber++;
        console.log(
            `\n[Batch ${batchNumber}] Fetching data ending at ${fetchEndDate.toISOString()}...`
        );
        const weatherData = await fetchWeatherData(fetchEndDate, DATA_LIMIT);

        if (weatherData.length === 0) {
            console.log(
                `[Batch ${batchNumber}] No more data or error. Stopping data fill.`
            );
            batchNumber--;
            break;
        }

        console.log(
            `[Batch ${batchNumber}] Received ${weatherData.length} data points`
        );

        let insertedCount = 0;
        let skippedCount = 0;
        let reachedExistingData = false;

        for (const dataPoint of weatherData) {
            try {
                const newWeather = convertWeatherData(dataPoint);
                if (latestDate && newWeather.date <= latestDate.date) {
                    console.log(
                        `[Batch ${batchNumber}] Reached existing data at ${newWeather.date.toISOString()}. Stopping fill operation.`
                    );
                    reachedExistingData = true;
                    break;
                }
                await db.insertInto("weather").values(newWeather).execute();
                insertedCount++;
            } catch (error) {
                if (
                    error instanceof Error &&
                    error.message.includes("duplicate")
                ) {
                    skippedCount++; // Graceful handling for duplicate keys
                } else {
                    skippedCount++;
                    console.error(
                        "[Batch ${batchNumber}] Error inserting data point. Error: ",
                        error
                    );
                }
            }
        }

        totalDataPointsFetched += insertedCount;
        console.log(
            `[Batch ${batchNumber}] Inserted: ${insertedCount}, Skipped: ${skippedCount}, Total: ${totalDataPointsFetched}`
        );

        if (reachedExistingData) {
            break;
        }

        // Get the earliest (oldest) date from THIS batch to set next fetch endpoint
        const earliestInBatch = weatherData[weatherData.length - 1];
        if (!earliestInBatch || !earliestInBatch.dateutc) {
            console.log("No valid date in batch, stopping.");
            break;
        }

        const previousEndDate = fetchEndDate;
        // Subtract one minute to avoid fetching the last record again in the next batch.
        fetchEndDate = new Date(earliestInBatch.dateutc - 60 * 1000);

        // Safety check to avoid infinite loops
        if (fetchEndDate >= previousEndDate) {
            console.log(
                "Warning: Not progressing in dates, stopping to avoid infinite loop."
            );
            break;
        }

        // API rate limiting delay, if looping again
        if (weatherData.length === DATA_LIMIT) {
            await new Promise((resolve) =>
                setTimeout(resolve, RATE_LIMIT_DELAY_MS)
            );
        } else {
            console.log(
                `[Batch ${batchNumber}] Received partial batch (${weatherData.length}/${DATA_LIMIT}), likely reached end of historical data.`
            );
            break;
        }
    }

    console.log("\n" + "=".repeat(50));
    console.log(`Data fill completed at ${new Date().toISOString()}!`);
    console.log(`Total batches: ${batchNumber}`);
    console.log(`Total data points inserted: ${totalDataPointsFetched}`);
    console.log("=".repeat(50));
};

export { fillWeatherData };
