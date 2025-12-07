import { apiGet } from "../api";
import type {
    ValueByMonthDto,
    ValueByYearDto,
    WeatherLatestDto,
} from "../dtos";

const getLatestWeather = async () => {
    return apiGet<WeatherLatestDto>("/api/latest");
};

const getMonthlyAverageTemperatures = async (month: number) => {
    return apiGet<ValueByMonthDto[]>(`/api/monthlyAvgTemps/${month}`);
};

const getMonthlyAvgIndoorTemps = async (month: number) => {
    return apiGet<ValueByMonthDto[]>(`/api/monthlyAvgIndoorTemps/${month}`);
};

const getMonthlyRain = async (month: number) => {
    return apiGet<ValueByMonthDto[]>(`/api/monthlyRain/${month}`);
};

const getWeatherDataYears = async () => {
    return apiGet<number[]>("/api/weatherDataYears");
};

const getAvgTempsByYear = async (year: number | null) => {
    return apiGet<ValueByYearDto[]>(`/api/avgTempsByYear/${year}`);
};

export {
    getLatestWeather,
    getMonthlyAverageTemperatures,
    getMonthlyAvgIndoorTemps,
    getMonthlyRain,
    getWeatherDataYears,
    getAvgTempsByYear,
};
