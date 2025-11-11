// Ambient weather response type
type DevicesResponse = {
    macAddress: string;
    lastData: WeatherData;
    info: {
        name: string;
    };
};

type WeatherData = {
    /** Epoch time in milliseconds */
    dateutc?: number;

    /** Outdoor temperature in Fahrenheit */
    tempf?: number;

    /** Outdoor humidity percentage */
    humidity?: number;

    /** Wind speed in miles per hour */
    windspeedmph?: number;

    /** Wind gust speed in miles per hour */
    windgustmph?: number;

    /** Maximum daily wind gust in miles per hour */
    maxdailygust?: number;

    /** Wind direction in degrees */
    winddir?: number;

    /** 10-minute average wind direction in degrees */
    winddir_avg10m?: number;

    /** UV index */
    uv?: number;

    /** Solar radiation in W/m² */
    solarradiation?: number;

    /** Hourly rain in inches */
    hourlyrainin?: number;

    /** Event rain in inches */
    eventrainin?: number;

    /** Daily rain in inches */
    dailyrainin?: number;

    /** Weekly rain in inches */
    weeklyrainin?: number;

    /** Monthly rain in inches */
    monthlyrainin?: number;

    /** Yearly rain in inches */
    yearlyrainin?: number;

    /** Outdoor sensor battery indicator (1 = good, 0 = low) */
    battout?: number;

    /** Indoor temperature in Fahrenheit */
    tempinf?: number;

    /** Indoor humidity percentage */
    humidityin?: number;

    /** Relative barometric pressure in inHg */
    baromrelin?: number;

    /** Absolute barometric pressure in inHg */
    baromabsin?: number;

    /** Indoor sensor battery indicator (1 = good, 0 = low) */
    battin?: number;

    /** Feels like temperature in Fahrenheit (outdoor) */
    feelsLike?: number;

    /** Feels like temperature in Fahrenheit (indoor) */
    feelsLikein?: number;

    /** Dew point in Fahrenheit (outdoor) */
    dewPoint?: number;

    /** Dew point in Fahrenheit (indoor) */
    dewPointin?: number;

    /** Last rain date */
    lastRain?: string;

    /** Date of the measurement */
    date: string;

    /** Passkey, undocumented in docs */
    passkey?: string;

    /** Loc, undocumentend in docs */
    loc?: string;
};

export { DevicesResponse, WeatherData };
