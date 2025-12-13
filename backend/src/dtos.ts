export type WeatherLatestDto = {
    date: Date;
    temp_c: number | null;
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
