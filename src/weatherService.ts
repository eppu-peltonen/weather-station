import { Weather } from "./models/weather";

const macAddress = process.env.DEVICE_MAC_ADDRESS;
const baseUrl = process.env.BASE_URL;
const apiKey = process.env.API_KEY;
const appKey = process.env.APP_KEY;

/**
 * A job that fills in missing weather data points at application startup.
 * NOTE: Ambient weather API has max limit of 288 data points per request.
 */
const fillWeatherData = async () => {
    console.log("Starting to fill missing weather data...");

    const latestData = await Weather.findOne({
        order: [["epochDateUtc", "DESC"]],
    });

    if (!latestData) {
        console.log("No existing weather data found. Skipping fill operation.");
    }
};

// TODO: Tähän ambient weatherin kutsuminen ja kutsu tätä fillWeatherDatassa
const fetchWeatherData = async () => {};

export { fillWeatherData };
