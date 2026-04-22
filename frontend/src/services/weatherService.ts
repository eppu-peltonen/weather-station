import { apiGet } from "../api";
import type {
    InboundMessageDetailDto,
    InboundMessageDto,
    PaginatedResponse,
    ValueByMonthDto,
    ValueByYearDto,
    WeatherLatestDto,
    WeatherLogDto,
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

const getWeatherLogs = async (params: {
    page: number;
    pageSize: number;
    startDate?: string;
    endDate?: string;
}) => {
    const searchParams = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
    });
    if (params.startDate) searchParams.set("startDate", params.startDate);
    if (params.endDate) searchParams.set("endDate", params.endDate);
    return apiGet<PaginatedResponse<WeatherLogDto>>(`/api/logs?${searchParams}`);
};

const getInboundMessages = async (params: {
    page: number;
    pageSize: number;
    startDate?: string;
    endDate?: string;
}) => {
    const searchParams = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
    });
    if (params.startDate) searchParams.set("startDate", params.startDate);
    if (params.endDate) searchParams.set("endDate", params.endDate);
    return apiGet<PaginatedResponse<InboundMessageDto>>(`/api/messages?${searchParams}`);
};

const getInboundMessageDetail = async (id: number) => {
    return apiGet<InboundMessageDetailDto>(`/api/messages/${id}`);
};

export {
    getLatestWeather,
    getMonthlyAverageTemperatures,
    getMonthlyAvgIndoorTemps,
    getMonthlyRain,
    getWeatherDataYears,
    getAvgTempsByYear,
    getWeatherLogs,
    getInboundMessages,
    getInboundMessageDetail,
};
