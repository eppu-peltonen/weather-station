export type WeatherLatestDto = {
    date: Date;
    temp_c: number | null;
    temp_in_c: number | null;
    humidity: number | null;
    humidity_in: number | null;
};

export type MonthlyAvgDto = {
    year: number;
    avgValue: number;
};
