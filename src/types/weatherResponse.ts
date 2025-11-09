// Ambient weather response type
type AmbientWeatherResponse = {
    macAddress: string;
    lastData: WeatherData;
    info: {
        name: string;
    };
};

type WeatherData = {
    dateutc?: number; // Epoch time in milliseconds
    tempf?: number; // Outdoor temperature in Fahrenheit
    humidity?: number; // Outdoor humidity percentage
    windspeedmph?: number; // Wind speed in miles per hour
    windgustmph?: number; // Wind gust speed in miles per hour
    maxdailygust?: number; // Maximum daily wind gust in miles per hour
    winddir?: number; // Wind direction in degrees
    winddir_avg10m?: number; // 10-minute average wind direction in degrees
    uv?: number; // UV index
    solarradiation?: number; // Solar radiation in W/m²
    hourlyrainin?: number; // Hourly rain in inches
    eventrainin?: number; // Event rain in inches
    dailyrainin?: number; // Daily rain in inches
    weeklyrainin?: number; // Weekly rain in inches
    monthlyrainin?: number; // Monthly rain in inches
    yearlyrainin?: number; // Yearly rain in inches
    battout?: number; // Outdoor sensor battery indicator (1 = good, 0 = low)
    tempinf?: number; // Indoor temperature in Fahrenheit
    humidityin?: number; // Indoor humidity percentage
    baromrelin?: number; // Relative barometric pressure in inHg
    baromabsin?: number; // Absolute barometric pressure in inHg
    battin?: number; // Indoor sensor battery indicator (1 = good, 0 = low)
    feelsLike?: number; // Feels like temperature in Fahrenheit (outdoor)
    feelsLikein?: number; // Feels like temperature in Fahrenheit (indoor)
    dewPoint?: number; // Dew point in Fahrenheit (outdoor)
    dewPointin?: number; // Dew point in Fahrenheit (indoor)
    lastRain?: string; // Last rain date in ISO format
    date: string; // Date of the measurement in ISO format
    passkey?: string; // API passkey
    loc?: string; // Location name
};

export { AmbientWeatherResponse, WeatherData };
