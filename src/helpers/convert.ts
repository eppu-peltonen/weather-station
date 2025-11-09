import { NewWeather } from "../types/weather.ts";
import { WeatherData } from "../types/weatherResponse.ts";

/**
 * Convert weather data from API format to database format, including unit conversions.
 */
const convertWeatherData = (data: WeatherData): NewWeather => {
    return {
        date_utc: data.dateutc ?? null,
        temp_c: data.tempf ? convertFtoC(data.tempf) : null,
        humidity: data.humidity ?? null,
        wind_speed_kph: data.windspeedmph ? convertMphToKph(data.windspeedmph) : null,
        wind_gust_kph: data.windgustmph ? convertMphToKph(data.windgustmph) : null,
        max_daily_gust_kph: data.maxdailygust ? convertMphToKph(data.maxdailygust) : null,
        wind_dir: data.winddir ?? null,
        wind_dir_avg10m: data.winddir_avg10m ?? null,
        uv: data.uv ?? null,
        solar_radiation: data.solarradiation ?? null,
        hourly_rain_mm: data.hourlyrainin ? convertInchesToMm(data.hourlyrainin) : null,
        event_rain_mm: data.eventrainin ? convertInchesToMm(data.eventrainin) : null,
        daily_rain_mm: data.dailyrainin ? convertInchesToMm(data.dailyrainin) : null,
        weekly_rain_mm: data.weeklyrainin ? convertInchesToMm(data.weeklyrainin) : null,
        monthly_rain_mm: data.monthlyrainin ? convertInchesToMm(data.monthlyrainin) : null,
        yearly_rain_mm: data.yearlyrainin ? convertInchesToMm(data.yearlyrainin) : null,
        batt_out: data.battout ?? null,
        temp_in_c: data.tempinf ? convertFtoC(data.tempinf) : null,
        humidity_in: data.humidityin ?? null,
        barom_rel_in: data.baromrelin ? convertInHgtoHpa(data.baromrelin) : null,
        barom_abs_in: data.baromabsin ? convertInHgtoHpa(data.baromabsin) : null,
        batt_in: data.battin ?? null,
        feels_like: data.feelsLike ? convertFtoC(data.feelsLike) : null,
        feels_like_in: data.feelsLikein ? convertFtoC(data.feelsLikein) : null,
        dew_point: data.dewPoint ? convertFtoC(data.dewPoint) : null,
        dew_point_in: data.dewPointin ? convertFtoC(data.dewPointin) : null,
        last_rain: data.lastRain ? new Date(data.lastRain) : null,
        date: new Date(data.date),
        pass: data.passkey ?? null,
        loc: data.loc ?? null,
    };
};

const convertFtoC = (tempF: number): number => {
    return ((tempF - 32) * 5) / 9;
};

const convertMphToKph = (speedMph: number): number => {
    return speedMph * 1.60934;
};

const convertInchesToMm = (inches: number): number => {
    return inches * 25.4;
};

const convertInHgtoHpa = (inHg: number): number => {
    return inHg * 33.8639;
};

export { convertWeatherData };
