const convertUtcDateToLocalDate = (utcDate: Date): Date => {
    const localDate = new Date(
        utcDate.getTime() + utcDate.getTimezoneOffset() * 60 * 1000,
    );

    const offset = utcDate.getTimezoneOffset() / 60;
    const hours = utcDate.getHours();
    localDate.setHours(hours - offset);

    return localDate;
};

const getLocalizedDateTimeString = (date: Date): string => {
    if (!date) {
        return "";
    }

    const localDate = convertUtcDateToLocalDate(new Date(date));

    return localDate.toLocaleString("fi-FI", {
        year: "2-digit",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getTemperatureDisplayName = (temp?: number | null): string => {
    if (!temp) {
        return "Ei saatavilla";
    }
    return `${temp.toLocaleString("fi-FI")} °C`;
};

const getPercentageDisplayName = (value?: number | null): string => {
    if (!value) {
        return "Ei saatavilla";
    }

    return `${value.toLocaleString("fi-FI")} %`;
};

export {
    convertUtcDateToLocalDate,
    getLocalizedDateTimeString,
    getTemperatureDisplayName,
    getPercentageDisplayName,
};
