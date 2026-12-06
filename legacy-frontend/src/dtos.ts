export type WeatherLatestDto = {
    date: Date;
    temp_c: number | null;
    daily_min_temp: number | null;
    daily_min_temp_at: Date | null;
    daily_max_temp: number | null;
    daily_max_temp_at: Date | null;
    temp_in_c: number | null;
    humidity: number | null;
    humidity_in: number | null;
    daily_rain_mm: number | null;
};

export type ValueByMonthDto = {
    year: number;
    value: number | null;
};

export type ValueByYearDto = {
    month: number;
    value: number | null;
};

export type WeatherLogDto = {
    id: number;
    created_at: string;
    level: string;
    log_message: string | null;
};

export type InboundMessageDto = {
    id: number;
    created_at: string;
    error_count: number;
};

export type InboundMessageDetailDto = {
    id: number;
    message: string | null;
    created_at: string;
    errors: WeatherLogDto[];
};

export type PaginatedResponse<T> = {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};

export type LoginRequestDto = {
    username: string;
    password: string;
};

export type MeDto = {
    username: string;
};

