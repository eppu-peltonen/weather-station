/**
 * Real-time API response from Ambient Weather
 */
type RealtimeResponse = {
    /** Device MAC address */
    macAddress: string;

    /** Epoch time in milliseconds */
    dateutc: number;

    /** Date of the measurement in ISO format */
    date: string;

    /** Wind direction in degrees */
    winddir?: number;

    /** Wind speed in miles per hour */
    windspeedmph?: number;

    /** Wind gust speed in miles per hour */
    windgustmph?: number;

    /** Maximum daily wind gust in miles per hour */
    maxdailygust?: number;

    /** Wind gust direction in degrees */
    windgustdir?: number;

    /** 2-minute average wind direction in degrees */
    winddir_avg2m?: number;

    /** 2-minute average wind speed in miles per hour */
    windspdmph_avg2m?: number;

    /** 10-minute average wind direction in degrees */
    winddir_avg10m?: number;

    /** 10-minute average wind speed in miles per hour */
    windspdmph_avg10m?: number;

    /** Outdoor temperature in Fahrenheit */
    tempf?: number;

    /** Outdoor humidity percentage */
    humidity?: number;

    /** Relative barometric pressure in inHg */
    baromrelin?: number;

    /** Absolute barometric pressure in inHg */
    baromabsin?: number;

    /** Indoor temperature in Fahrenheit */
    tempinf?: number;

    /** Indoor humidity percentage */
    humidityin?: number;

    /** Hourly rain in inches */
    hourlyrainin?: number;

    /** Daily rain in inches */
    dailyrainin?: number;

    /** Monthly rain in inches */
    monthlyrainin?: number;

    /** Yearly rain in inches */
    yearlyrainin?: number;

    /** Feels like temperature in Fahrenheit */
    feelsLike?: number;

    /** Dew point in Fahrenheit */
    dewPoint?: number;

    /** Timezone */
    tz?: string;

    /** Device information */
    device?: {
        /** Device MAC address */
        macAddress: string;

        /** Device information */
        info: {
            /** Device name */
            name: string;

            /** Device coordinates */
            coords?: {
                coords: {
                    /** Latitude */
                    lat: number;
                    /** Longitude */
                    lon: number;
                };
            };

            /** Physical street address */
            address?: string;

            /** Location name */
            location?: string;

            /** Elevation in meters */
            elevation?: number;

            /** GeoJSON point */
            geo?: {
                type: "Point";
                coordinates: [number, number];
            };
        };

        /** Last data received from device */
        lastData?: {
            /** Epoch time in milliseconds */
            dateutc: number;

            /** Date of the measurement in ISO format */
            date: string;

            /** Wind direction in degrees */
            winddir?: number;

            /** Wind speed in miles per hour */
            windspeedmph?: number;

            /** Wind gust speed in miles per hour */
            windgustmph?: number;

            /** Maximum daily wind gust in miles per hour */
            maxdailygust?: number;

            /** Wind gust direction in degrees */
            windgustdir?: number;

            /** 2-minute average wind direction in degrees */
            winddir_avg2m?: number;

            /** 2-minute average wind speed in miles per hour */
            windspdmph_avg2m?: number;

            /** 10-minute average wind direction in degrees */
            winddir_avg10m?: number;

            /** 10-minute average wind speed in miles per hour */
            windspdmph_avg10m?: number;

            /** Outdoor temperature in Fahrenheit */
            tempf?: number;

            /** Outdoor humidity percentage */
            humidity?: number;

            /** Relative barometric pressure in inHg */
            baromrelin?: number;

            /** Absolute barometric pressure in inHg */
            baromabsin?: number;

            /** Indoor temperature in Fahrenheit */
            tempinf?: number;

            /** Indoor humidity percentage */
            humidityin?: number;

            /** Hourly rain in inches */
            hourlyrainin?: number;

            /** Daily rain in inches */
            dailyrainin?: number;

            /** Monthly rain in inches */
            monthlyrainin?: number;

            /** Yearly rain in inches */
            yearlyrainin?: number;

            /** Feels like temperature in Fahrenheit */
            feelsLike?: number;

            /** Dew point in Fahrenheit */
            dewPoint?: number;

            /** Device ID */
            deviceId?: string;

            /** Timezone */
            tz?: string;
        };

        /** API key for the user this device belongs to */
        apiKey?: string;
    };
};

export { RealtimeResponse };