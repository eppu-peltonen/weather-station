export type WeatherLatestDto = {
    date: Date;
    temp_c: number | null;
    temp_in_c: number | null;
    humidity: number | null;
    humidity_in: number | null;
    daily_rain_mm: number | null;
    daily_min_temp: number | null;
    daily_min_temp_at: Date | null;
    daily_max_temp: number | null;
    daily_max_temp_at: Date | null;
};

export type ValueByMonthDto = {
    year: number;
    value: number | null;
};

export type ValueByYearDto = {
    month: number;
    value: number | null;
};

export type MinMaxDto = {
    min: number | null;
    minAt: Date | null;
    max: number | null;
    maxAt: Date | null;
};

export type WeatherLogDto = {
    id: number;
    created_at: Date;
    level: string;
    log_message: string | null;
};

export type PaginatedResponse<T> = {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};
