import { apiGet } from "../api";
import type { MonthlyStatDto, WeatherLatestDto } from "../dtos";

const getLatestWeather = async () => {
    return apiGet<WeatherLatestDto>("/api/latest");
};

const getMonthlyAverageTemperatures = async (month: number) => {
    return apiGet<MonthlyStatDto[]>(`/api/monthlyAvgTemps/${month}`);
};

const getMonthlyAvgIndoorTemps = async (month: number) => {
    return apiGet<MonthlyStatDto[]>(`/api/monthlyAvgIndoorTemps/${month}`);
};

const getMonthlyRain = async (month: number) => {
    return apiGet<MonthlyStatDto[]>(`/api/monthlyRain/${month}`);
};

export {
    getLatestWeather,
    getMonthlyAverageTemperatures,
    getMonthlyAvgIndoorTemps,
    getMonthlyRain,
};
