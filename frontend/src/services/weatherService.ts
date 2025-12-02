import { apiGet } from "../api";
import type { WeatherLatestDto } from "../types/weatherLatestDto";

const getLatestWeather = async () => {
    return apiGet<WeatherLatestDto>("/api/latest");
};

type MonthlyAvgTempDTO = {
    year: number;
    avgTempC: number;
};

const getMonthlyAverageTemperatures = async (monthNumber: number) => {
    return apiGet<MonthlyAvgTempDTO[]>(
        `/api/monthlyAverageTemperatures/${monthNumber}`,
    );
};

export { getLatestWeather, getMonthlyAverageTemperatures };
