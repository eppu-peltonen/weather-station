const getLocalizedDateTimeString = (utcDate: Date): string => {
    if (!utcDate) {
        return "";
    }

    const localDate = new Date(utcDate);

    const weekday = localDate.toLocaleDateString("fi-FI", { weekday: "long" });
    const capitalizedWeekday =
        weekday.charAt(0).toUpperCase() + weekday.slice(1);

    const day = localDate.getDate();
    const month = localDate.getMonth() + 1;

    const hours = localDate.getHours().toString().padStart(2, "0");
    const minutes = localDate.getMinutes().toString().padStart(2, "0");

    return `${capitalizedWeekday} ${day}.${month} klo ${hours}:${minutes}`;
};

const getLocalizedTimeString = (utcDate?: Date | null): string => {
    if (!utcDate) {
        return "";
    }

    const localDate = new Date(utcDate);

    return localDate.toLocaleString("fi-FI", {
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
    getLocalizedTimeString,
    getTemperatureDisplayName,
    getPercentageDisplayName,
    getMillimetersDisplayName,
};
