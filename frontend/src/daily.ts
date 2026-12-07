// The request and response of /api/daily.

type DailyField = {
    mean?: number | null;
    max?: number | null;
    total?: number | null;
};

/** One row of /api/daily. */
export type DailyDto = {
    day: string;
    incomplete: boolean;
    fields: Record<string, DailyField | undefined>;
};

/** The name of a daily statistic. */
export type DailyStatistic = keyof DailyField;

/** The days a request asks for, both inclusive. */
export type DayRange = { from: string; to: string };

export const dailyPath = ({ from, to }: DayRange) =>
    `/daily?from=${from}&to=${to}`;
