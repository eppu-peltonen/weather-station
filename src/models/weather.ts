import { Model, DataTypes, Sequelize } from "sequelize";

// Ambient weather response type
type WeatherResponse = {
    dateUtc: number;
    tempF?: number;
    humidity?: number;
    windSpeedMph?: number;
    windGustMph?: number;
    maxDailyGust?: number;
    windDir?: number;
    windDir_Avg10m?: number;
    uv?: number;
    solarRadiation?: number;
    hourlyRainIn?: number;
    eventRainIn?: number;
    dailyRainIn?: number;
    weeklyRainIn?: number;
    monthlyRainIn?: number;
    yearlyRainIn?: number;
    battOut?: number;
    tempInF?: number;
    humidityIn?: number;
    baromRelIn?: number;
    baromAbsIn?: number;
    battIn?: number;
    feelsLike?: number;
    dewPoint?: number;
    feelsLikeIn?: number;
    dewPointin?: number;
    lastRain?: Date;
    date: Date;
    passkey?: string;
    loc?: string;
};

class Weather extends Model {
    declare id: number;
    declare epochDateUtc: number;
    declare tempC: number;
    declare humidity: number;
    declare windSpeedKph: number; // instantaneous wind speed, kph
    declare windGustKph: number; // max wind speed in the last 10 minutes, kph
    declare maxDailyGustKph: number; // Maximum wind speed in last day, kph
    declare windDir: number; // instantaneous wind direction, 0-360º
    declare windDir_Avg10m: number; // Average wind direction, 10 minute average, 0-360º
    declare uv: number; //Ultra-Violet Radiation Index, integer
    declare solarRadiation: number; // Solar Radiation, W/m^2
    declare hourlyRainMm: number;
    declare eventRainMm: number; // Event rain, mm (current rain)
    declare dailyRainMm: number;
    declare weeklyRainMm: number;
    declare monthlyRainMm: number;
    declare yearlyRainMm: number;
    declare battOut: number; // Outdoor battery, 1 = OK, 0 = LOW
    declare tempInC: number; // Indoor temperature, Celsius
    declare humidityIn: number; // Indoor humidity, %
    declare baromRelIn: number; // Relative barometric pressure, inHg
    declare baromAbsIn: number; // Absolute barometric pressure, inHg
    declare battIn: number; // Indoor battery, 1 = OK, 0 = LOW
    declare feelsLike: number;
    declare dewPoint: number; // Dew Point, Celsius
    declare feelsLikeIn: number; // Indoor feels like
    declare dewPointin: number; // Indoor dew point
    declare lastRain: Date;
    declare date: Date; // Human Readable Date, string (converted on server from dateutc)
}

const initWeatherModel = (sequelize: Sequelize) => {
    Weather.init(
        {
            id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true,
            },
            epochDateUtc: {
                type: DataTypes.BIGINT,
            },
            tempC: {
                type: DataTypes.FLOAT,
            },
            humidity: {
                type: DataTypes.INTEGER,
            },
            windSpeedKph: {
                type: DataTypes.FLOAT,
            },
            windGustKph: {
                type: DataTypes.FLOAT,
            },
            maxDailyGustKph: {
                type: DataTypes.FLOAT,
            },
            windDir: {
                type: DataTypes.INTEGER,
            },
            windDir_Avg10m: {
                type: DataTypes.INTEGER,
            },
            uv: {
                type: DataTypes.INTEGER,
            },
            solarRadiation: {
                type: DataTypes.FLOAT,
            },
            hourlyRainMm: {
                type: DataTypes.FLOAT,
            },
            eventRainMm: {
                type: DataTypes.FLOAT,
            },
            dailyRainMm: {
                type: DataTypes.FLOAT,
            },
            weeklyRainMm: {
                type: DataTypes.FLOAT,
            },
            monthlyRainMm: {
                type: DataTypes.FLOAT,
            },
            yearlyRainMm: {
                type: DataTypes.FLOAT,
            },
            battOut: {
                type: DataTypes.INTEGER,
            },
            tempInC: {
                type: DataTypes.FLOAT,
            },
            humidityIn: {
                type: DataTypes.INTEGER,
            },
            baromRelIn: {
                type: DataTypes.FLOAT,
            },
            baromAbsIn: {
                type: DataTypes.FLOAT,
            },
            battIn: {
                type: DataTypes.INTEGER,
            },
            feelsLike: {
                type: DataTypes.FLOAT,
            },
            dewPoint: {
                type: DataTypes.FLOAT,
            },
            feelsLikeIn: {
                type: DataTypes.FLOAT,
            },
            dewPointin: {
                type: DataTypes.FLOAT,
            },
            lastRain: {
                type: DataTypes.DATE,
            },
            date: {
                type: DataTypes.DATE,
                allowNull: false,
            },
        },
        {
            sequelize,
            tableName: "Weather",
            timestamps: true,
        }
    );

    return Weather;
};

export { Weather, initWeatherModel };
