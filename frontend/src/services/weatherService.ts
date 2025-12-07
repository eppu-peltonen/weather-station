import { apiGet } from "../api";
import type { MonthlyAvgDto, WeatherLatestDto } from "../dtos";

const getLatestWeather = async () => {
    return apiGet<WeatherLatestDto>("/api/latest");
};

const getMonthlyAverageTemperatures = async (month: number) => {
    return apiGet<MonthlyAvgDto[]>(`/api/monthlyAvgTemps/${month}`);
};

const getMonthlyAvgIndoorTemps = async (month: number) => {
    return apiGet<MonthlyAvgDto[]>(`/api/monthlyAvgIndoorTemps/${month}`);
};

export {
    getLatestWeather,
    getMonthlyAverageTemperatures,
    getMonthlyAvgIndoorTemps,
};
