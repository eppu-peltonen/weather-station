const getLocalizedDateTimeString = (utcDate: Date): string => {
    if (!utcDate) {
        return "";
    }

    const localDate = new Date(utcDate);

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

const getMillimetersDisplayName = (value?: number | null): string => {
    if (!value) {
        return "Ei saatavilla";
    }
    return `${value.toLocaleString("fi-FI")} mm`;
};

export {
    getLocalizedDateTimeString,
    getTemperatureDisplayName,
    getPercentageDisplayName,
    getMillimetersDisplayName,
};
