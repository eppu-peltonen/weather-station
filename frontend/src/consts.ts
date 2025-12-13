export const months = [
    { monthNumber: 1, name: "Tammikuu" },
    { monthNumber: 2, name: "Helmikuu" },
    { monthNumber: 3, name: "Maaliskuu" },
    { monthNumber: 4, name: "Huhtikuu" },
    { monthNumber: 5, name: "Toukokuu" },
    { monthNumber: 6, name: "Kesäkuu" },
    { monthNumber: 7, name: "Heinäkuu" },
    { monthNumber: 8, name: "Elokuu" },
    { monthNumber: 9, name: "Syyskuu" },
    { monthNumber: 10, name: "Lokakuu" },
    { monthNumber: 11, name: "Marraskuu" },
    { monthNumber: 12, name: "Joulukuu" },
] as const;

export type Month = (typeof months)[number];

export const measureLookup = {
    temperature: "Lämpötila",
    temperatureMax: "Päivän ylin lämpötila",
    temperatureMin: "Päivän alin lämpötila",
    indoorTemperature: "Sisälämpötila",
    humidity: "Ilmankosteus",
    humidityIndoor: "Sisäilmankosteus",
    pressure: "Ilmanpaine",
    rainfall: "Sademäärä",
} as const;

export const unitsLookup = {
    celsius: "°C",
    percentage: "%",
    mm: "mm",
    hPa: "hPa",
};
