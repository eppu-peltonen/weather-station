import { apiGet } from "../api";
import type { WeatherLatestDto } from "../types/weatherLatestDto";

const getLatestWeather = async () => {
    return apiGet<WeatherLatestDto>("/api/latest");
};

export { getLatestWeather };
